import React, { useState, useEffect, useCallback } from "react";
import {
  Card,
  Button,
  Modal,
  Input,
  Tag,
  Typography,
  Space,
  message,
  Spin,
  Empty,
  Popconfirm,
  Tabs,
  Tooltip,
  Divider,
  Alert,
} from "antd";
import {
  PlusOutlined,
  CopyOutlined,
  CheckCircleFilled,
  EditOutlined,
  DeleteOutlined,
  CheckOutlined,
  LockFilled,
  UserOutlined,
  CodeOutlined,
} from "@ant-design/icons";
import { promptAPI } from "../api";

const { Text, Title } = Typography;
const { TextArea } = Input;

const SCENARIO_CONFIG = {
  screening: {
    label: "简历筛选",
    variables: ["jd_content", "resume_text", "resume_filename"],
    variableDescriptions: {
      jd_content: "岗位描述内容",
      resume_text: "简历解析后的文本",
      resume_filename: "简历文件名",
    },
  },
  evaluation: {
    label: "面试评估",
    variables: ["candidate_name", "interview_transcript"],
    variableDescriptions: {
      candidate_name: "候选人姓名",
      interview_transcript: "面试文字记录",
    },
  },
};

export default function Prompts() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("screening");

  // Editor modal state
  const [editorVisible, setEditorVisible] = useState(false);
  const [editorMode, setEditorMode] = useState("create"); // create | edit | view
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [editName, setEditName] = useState("");
  const [editContent, setEditContent] = useState("");
  const [saving, setSaving] = useState(false);

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const [screenRes, evalRes] = await Promise.all([
        promptAPI.list("screening"),
        promptAPI.list("evaluation"),
      ]);
      setTemplates([...screenRes.data, ...evalRes.data]);
    } catch {
      message.error("加载模板列表失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const getFilteredTemplates = (scenario) =>
    templates.filter((t) => t.scenario === scenario);

  const getActiveTemplate = (scenario) =>
    templates.find((t) => t.scenario === scenario && t.is_active);

  const getPresets = (scenario) =>
    templates.filter((t) => t.scenario === scenario && t.is_preset);

  const getUserTemplates = (scenario) =>
    templates.filter((t) => t.scenario === scenario && !t.is_preset);

  // ── Editor Logic ──

  const openCreate = (scenario) => {
    setEditorMode("create");
    setEditingTemplate(null);
    setEditName("");
    setEditContent("");
    setEditorVisible(true);
  };

  const openView = (template) => {
    setEditorMode("view");
    setEditingTemplate(template);
    setEditName(template.name);
    setEditContent(template.content);
    setEditorVisible(true);
  };

  const openEdit = (template) => {
    setEditorMode("edit");
    setEditingTemplate(template);
    setEditName(template.name);
    setEditContent(template.content);
    setEditorVisible(true);
  };

  const switchToEdit = () => {
    setEditorMode("edit");
  };

  const closeEditor = () => {
    setEditorVisible(false);
    setEditingTemplate(null);
  };

  const handleSave = async () => {
    if (!editName.trim()) {
      message.error("请输入模板名称");
      return;
    }
    if (!editContent.trim()) {
      message.error("请输入 Prompt 内容");
      return;
    }

    setSaving(true);
    try {
      if (editorMode === "create") {
        const res = await promptAPI.create({
          name: editName.trim(),
          scenario: activeTab,
          content: editContent,
        });
        setTemplates((prev) => [...prev, res.data]);
        message.success("模板创建成功");
        closeEditor();
      } else if (editorMode === "edit") {
        const res = await promptAPI.update(editingTemplate.id, {
          name: editName.trim(),
          content: editContent,
        });
        setTemplates((prev) =>
          prev.map((t) => (t.id === res.data.id ? res.data : t))
        );
        message.success("模板已更新");
        closeEditor();
      }
    } catch (err) {
      message.error(err.response?.data?.detail || "保存失败");
    } finally {
      setSaving(false);
    }
  };

  const handleActivate = async (template) => {
    try {
      const res = await promptAPI.activate(template.id);
      setTemplates((prev) => {
        // Deactivate all same-scenario templates for this user
        const updated = prev.map((t) => {
          if (t.scenario === template.scenario && t.user_id != null) {
            return { ...t, is_active: false };
          }
          return t;
        });
        // Set the activated one
        return updated.map((t) =>
          t.id === res.data.id ? { ...res.data } : t
        );
      });
      message.success(
        template.is_preset
          ? "已复制预设模板并设为当前使用"
          : "已切换为当前模板"
      );
      closeEditor();
    } catch (err) {
      message.error(err.response?.data?.detail || "切换失败");
    }
  };

  const handleClone = async (template) => {
    try {
      const res = await promptAPI.clone(template.id);
      setTemplates((prev) => [...prev, res.data]);
      message.success("已复制为自定义模板");
    } catch (err) {
      message.error(err.response?.data?.detail || "复制失败");
    }
  };

  const handleDelete = async (template) => {
    try {
      await promptAPI.delete(template.id);
      setTemplates((prev) => prev.filter((t) => t.id !== template.id));
      message.success("已删除");
      closeEditor();
    } catch (err) {
      message.error(err.response?.data?.detail || "删除失败");
    }
  };

  // ── Insert variable into editor ──

  const insertVariable = (varName) => {
    const placeholder = `{${varName}}`;
    setEditContent((prev) => prev + placeholder);
  };

  // ── Render helpers ──

  const renderTemplateCard = (template) => {
    const isPreset = template.is_preset;
    const isActive = template.is_active;

    return (
      <Card
        key={template.id}
        size="small"
        hoverable
        style={{
          marginBottom: 12,
          border: isActive ? "2px solid #52c41a" : undefined,
          opacity: isPreset && !isActive ? 0.8 : 1,
        }}
        actions={
          isPreset
            ? [
                <Tooltip title="复制并编辑" key="clone">
                  <CopyOutlined onClick={() => handleClone(template)} />
                </Tooltip>,
                <Tooltip title="设为当前模板" key="activate-preset">
                  <CheckOutlined
                    style={{ color: isActive ? "#52c41a" : undefined }}
                    onClick={() => handleActivate(template)}
                  />
                </Tooltip>,
              ]
            : [
                <Tooltip title="设为当前模板" key="activate">
                  <CheckOutlined
                    style={{ color: isActive ? "#52c41a" : undefined }}
                    onClick={() => handleActivate(template)}
                  />
                </Tooltip>,
                <Tooltip title="编辑" key="edit">
                  <EditOutlined onClick={() => openEdit(template)} />
                </Tooltip>,
                <Popconfirm
                  title="确定删除此模板？"
                  key="delete"
                  onConfirm={() => handleDelete(template)}
                >
                  <DeleteOutlined style={{ color: "#ff4d4f" }} />
                </Popconfirm>,
              ]
        }
      >
        <Card.Meta
          avatar={
            isPreset ? (
              <LockFilled style={{ fontSize: 20, color: "#999" }} />
            ) : (
              <UserOutlined style={{ fontSize: 20, color: "#1677ff" }} />
            )
          }
          title={
            <Space>
              {template.name}
              {isActive && (
                <Tag color="success" icon={<CheckCircleFilled />}>
                  使用中
                </Tag>
              )}
              {isPreset && !isActive && (
                <Tag color="default">预设</Tag>
              )}
            </Space>
          }
          description={
            <Text
              type="secondary"
              ellipsis={{ tooltip: template.content }}
              style={{ display: "block", maxWidth: "100%" }}
            >
              {template.content.slice(0, 120)}...
            </Text>
          }
        />
      </Card>
    );
  };

  const renderScenarioTab = (scenario) => {
    const config = SCENARIO_CONFIG[scenario];
    const activeTemplate = getActiveTemplate(scenario);
    const presets = getPresets(scenario);
    const userTemplates = getUserTemplates(scenario);

    if (loading) {
      return (
        <div style={{ textAlign: "center", padding: 60 }}>
          <Spin size="large" />
        </div>
      );
    }

    return (
      <div>
        {/* Current active template */}
        {activeTemplate && activeTemplate.is_preset && (
          <Alert
            message="当前使用预设模板，建议复制后自定义以获得更好的控制"
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            action={
              <Button size="small" onClick={() => handleClone(activeTemplate)}>
                复制并编辑
              </Button>
            }
          />
        )}

        {/* System presets */}
        <Title level={5} style={{ marginTop: 0, marginBottom: 12 }}>
          <LockFilled style={{ fontSize: 16, color: "#999", marginRight: 8 }} />
          预设模板
        </Title>
        {presets.length === 0 ? (
          <Empty description="暂无预设模板" />
        ) : (
          presets.map(renderTemplateCard)
        )}

        <Divider />

        {/* Custom templates */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <Title level={5} style={{ margin: 0 }}>
            <UserOutlined
              style={{ fontSize: 16, color: "#1677ff", marginRight: 8 }}
            />
            我的自定义模板
          </Title>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => openCreate(scenario)}
          >
            新建模板
          </Button>
        </div>
        {userTemplates.length === 0 ? (
          <Empty
            description="还没有自定义模板，点击「新建模板」创建"
            style={{ marginTop: 24 }}
          />
        ) : (
          userTemplates.map(renderTemplateCard)
        )}
      </div>
    );
  };

  // ── Variable reference panel ──
  const renderVariablePanel = (scenario) => {
    const config = SCENARIO_CONFIG[scenario];
    if (!config) return null;

    return (
      <Card
        size="small"
        title={
          <Space>
            <CodeOutlined />
            <span>可用变量</span>
          </Space>
        }
        style={{ marginBottom: 12, background: "#fafafa" }}
      >
        <Text type="secondary" style={{ display: "block", marginBottom: 8 }}>
          点击变量名即可插入到 Prompt 中：
        </Text>
        <Space wrap>
          {config.variables.map((v) => (
            <Tooltip title={config.variableDescriptions[v] || v} key={v}>
              <Button
                size="small"
                type="dashed"
                onClick={() => insertVariable(v)}
                icon={<CodeOutlined />}
              >
                {'{'}{v}{'}'}
              </Button>
            </Tooltip>
          ))}
        </Space>
      </Card>
    );
  };

  // ── Editor Modal ──
  const renderEditorModal = () => {
    if (!editorVisible) return null;

    const isViewMode = editorMode === "view";
    const isPreset = editingTemplate?.is_preset;

    return (
      <Modal
        title={
          editorMode === "create"
            ? "新建 Prompt 模板"
            : isViewMode && isPreset
            ? "预设模板预览"
            : "编辑 Prompt 模板"
        }
        open={editorVisible}
        onCancel={closeEditor}
        width={900}
        footer={
          editorMode === "create"
            ? [
                <Button key="cancel" onClick={closeEditor}>
                  取消
                </Button>,
                <Button
                  key="save"
                  type="primary"
                  loading={saving}
                  onClick={handleSave}
                >
                  创建模板
                </Button>,
              ]
            : isViewMode && isPreset
            ? [
                <Button key="close" onClick={closeEditor}>
                  关闭
                </Button>,
                <Button
                  key="clone"
                  icon={<CopyOutlined />}
                  onClick={() => {
                    handleClone(editingTemplate);
                    closeEditor();
                  }}
                >
                  复制并编辑
                </Button>,
                <Button
                  key="activate"
                  type="primary"
                  icon={<CheckOutlined />}
                  onClick={() => handleActivate(editingTemplate)}
                >
                  直接设为当前模板
                </Button>,
              ]
            : [
                <Button key="cancel" onClick={closeEditor}>
                  取消
                </Button>,
                <Popconfirm
                  title="确定删除？"
                  key="delete"
                  onConfirm={() => handleDelete(editingTemplate)}
                >
                  <Button danger icon={<DeleteOutlined />}>
                    删除
                  </Button>
                </Popconfirm>,
                <Button
                  key="activate"
                  icon={<CheckOutlined />}
                  onClick={() => handleActivate(editingTemplate)}
                  disabled={editingTemplate?.is_active}
                >
                  {editingTemplate?.is_active ? "当前使用中" : "设为当前模板"}
                </Button>,
                <Button
                  key="save"
                  type="primary"
                  loading={saving}
                  onClick={handleSave}
                >
                  保存
                </Button>,
              ]
        }
      >
        <Space
          direction="vertical"
          style={{ width: "100%" }}
          size="middle"
        >
          <Input
            placeholder="模板名称"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            disabled={isViewMode}
            addonBefore={`${
              SCENARIO_CONFIG[activeTab]?.label
            } 模板`}
          />

          {renderVariablePanel(activeTab)}

          <div>
            <Text strong style={{ display: "block", marginBottom: 4 }}>
              Prompt 内容
            </Text>
            <TextArea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={18}
              disabled={isViewMode}
              style={{
                fontFamily: "'Courier New', Courier, monospace",
                fontSize: 13,
                lineHeight: 1.6,
              }}
            />
          </div>
        </Space>
      </Modal>
    );
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <Title level={4} style={{ margin: 0 }}>
          Prompt 管理
        </Title>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: "screening",
            label: `简历筛选 Prompt`,
            children: renderScenarioTab("screening"),
          },
          {
            key: "evaluation",
            label: `面试评估 Prompt`,
            children: renderScenarioTab("evaluation"),
          },
        ]}
      />

      {renderEditorModal()}

      <Card
        size="small"
        style={{ marginTop: 16, background: "#fafafa" }}
      >
        <Text type="secondary">
          <strong>说明：</strong>
          系统预设模板不可编辑。点击「复制并编辑」可创建自定义副本并进行修改。每个场景只能有一个当前使用中的模板，若未设置任何自定义模板为"使用中"，系统将自动使用默认预设模板。
        </Text>
      </Card>
    </div>
  );
}
