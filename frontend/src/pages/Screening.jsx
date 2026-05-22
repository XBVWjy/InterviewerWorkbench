import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Card,
  Select,
  Input,
  Upload,
  Button,
  Table,
  Tag,
  Space,
  message,
  Modal,
  Spin,
  Typography,
  Tabs,
} from "antd";
import {
  UploadOutlined,
  SearchOutlined,
  EyeOutlined,
  FileTextOutlined,
  InboxOutlined,
} from "@ant-design/icons";
import { jdAPI, screeningAPI } from "../api";

const { TextArea } = Input;
const { Text } = Typography;
const { Dragger } = Upload;

// ── helpers ──
const clamp = (text, max) => {
  if (!text || text.length <= max) return text || "";
  return text.slice(0, max) + "...";
};

const pickQuestions = (text, limit = 5, eachMax = 30) => {
  if (!text) return [];
  const lines = text.split("\n").filter((l) => l.trim());
  const out = [];
  for (const line of lines) {
    const m = line.match(/^\s*\d+[.、)\s]\s*(.+)/);
    const body = m ? m[1].trim() : line.trim();
    out.push(body.length > eachMax ? body.slice(0, eachMax) + "..." : body);
    if (out.length >= limit) break;
  }
  return out;
};

export default function Screening() {
  const [jds, setJds] = useState([]);
  const [jdMode, setJdMode] = useState("select");
  const [selectedJdId, setSelectedJdId] = useState(null);
  const [manualJd, setManualJd] = useState("");
  const [jdFile, setJdFile] = useState(null);
  const [resumeFiles, setResumeFiles] = useState([]);
  const [screening, setScreening] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState("new");
  const pollingRef = useRef(null);

  useEffect(() => {
    loadJDs();
    loadHistory();
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  const loadJDs = async () => {
    try {
      const res = await jdAPI.list();
      setJds(res.data);
    } catch {
      // ignore
    }
  };

  const loadHistory = async () => {
    try {
      const res = await screeningAPI.list();
      setHistory(res.data);
    } catch {
      // ignore
    }
  };

  const startPolling = useCallback((screeningId) => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    pollingRef.current = setInterval(async () => {
      try {
        const res = await screeningAPI.get(screeningId);
        setScreening(res.data);
        if (
          res.data.status === "completed" ||
          res.data.status === "failed"
        ) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
          setLoading(false);
          loadHistory();
          if (res.data.status === "completed") {
            message.success("筛选完成！");
          } else {
            message.error("筛选任务失败");
          }
        }
      } catch {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
        setLoading(false);
      }
    }, 2000);
  }, []);

  const startScreening = async () => {
    if (jdMode === "select" && !selectedJdId) {
      message.error("请选择一个JD");
      return;
    }
    if (jdMode === "manual" && !manualJd.trim()) {
      message.error("请填写JD内容");
      return;
    }
    if (jdMode === "upload" && !jdFile) {
      message.error("请上传JD文件");
      return;
    }
    if (resumeFiles.length === 0) {
      message.error("请上传至少一份简历");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      if (jdMode === "select") {
        formData.append("jd_id", selectedJdId);
      } else if (jdMode === "manual") {
        formData.append("jd_content", manualJd);
      } else if (jdMode === "upload") {
        formData.append("upload_jd", jdFile);
      }
      resumeFiles.forEach((file) => {
        formData.append("files", file.originFileObj || file);
      });

      const res = await screeningAPI.create(formData);
      message.info("筛选任务已创建，正在处理中...");
      startPolling(res.data.id);
    } catch (err) {
      message.error(err.response?.data?.detail || "创建筛选任务失败");
      setLoading(false);
    }
  };

  const viewHistoryDetail = async (id) => {
    try {
      const res = await screeningAPI.get(id);
      setScreening(res.data);
      setActiveTab("new");
    } catch {
      message.error("加载筛选详情失败");
    }
  };

  const showDetailModal = (record) => {
    const questions = pickQuestions(record.interview_questions);
    Modal.info({
      title: `${record.resume_filename} - 评估详情`,
      width: 700,
      content: (
        <div>
          {record.highlights && (
            <div style={{ marginBottom: 16 }}>
              <Text strong>亮点：</Text>
              <Text>{clamp(record.highlights, 150)}</Text>
            </div>
          )}
          {record.risks && (
            <div style={{ marginBottom: 16 }}>
              <Text strong>不足/风险：</Text>
              <Text>{clamp(record.risks, 150)}</Text>
            </div>
          )}
          {record.overall_comment && (
            <div style={{ marginBottom: 16 }}>
              <Text strong>综合评价：</Text>
              <Text>{clamp(record.overall_comment, 100)}</Text>
            </div>
          )}
          {questions.length > 0 && (
            <div>
              <Text strong>面试问题：</Text>
              <ol style={{ marginTop: 4, paddingLeft: 20 }}>
                {questions.map((q, i) => (
                  <li key={i} style={{ marginBottom: 4 }}>{q}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      ),
    });
  };

  const columns = [
    {
      title: "简历文件",
      dataIndex: "resume_filename",
      key: "filename",
      render: (text, record) => (
        <Space>
          <FileTextOutlined />
          <a
            onClick={() => {
              const url = screeningAPI.previewUrl(record.resume_file_path);
              window.open(url, "_blank");
            }}
          >
            {text}
          </a>
        </Space>
      ),
    },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      width: 100,
      render: (status) => {
        const map = {
          pending: { color: "default", text: "等待中" },
          processing: { color: "processing", text: "处理中" },
          completed: { color: "success", text: "已完成" },
          failed: { color: "error", text: "失败" },
        };
        const info = map[status] || { color: "default", text: status };
        return <Tag color={info.color}>{info.text}</Tag>;
      },
    },
    {
      title: "综合评分",
      dataIndex: "score",
      key: "score",
      width: 100,
      sorter: (a, b) => (a.score || 0) - (b.score || 0),
      defaultSortOrder: "descend",
      render: (score) =>
        score != null ? <strong>{score}</strong> : "-",
    },
    {
      title: "推荐面试",
      dataIndex: "recommend_interview",
      key: "recommend",
      width: 100,
      render: (val) => {
        if (val === null || val === undefined) return "-";
        return val ? (
          <Tag color="success">推荐</Tag>
        ) : (
          <Tag color="error">不推荐</Tag>
        );
      },
    },
    {
      title: "操作",
      key: "action",
      width: 80,
      render: (_, record) =>
        record.status === "completed" ? (
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => showDetailModal(record)}
          >
            详情
          </Button>
        ) : null,
    },
  ];

  const historyColumns = [
    { title: "ID", dataIndex: "id", key: "id", width: 60 },
    {
      title: "JD内容",
      dataIndex: "jd_content",
      key: "jd",
      ellipsis: true,
    },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      width: 100,
      render: (s) => {
        const map = {
          pending: "等待中",
          processing: "处理中",
          completed: "已完成",
          failed: "失败",
        };
        return map[s] || s;
      },
    },
    {
      title: "简历数",
      dataIndex: "candidate_count",
      key: "count",
      width: 80,
    },
    {
      title: "时间",
      dataIndex: "created_at",
      key: "time",
      width: 170,
      render: (t) => new Date(t).toLocaleString(),
    },
    {
      title: "操作",
      key: "action",
      width: 80,
      render: (_, record) => (
        <Button type="link" onClick={() => viewHistoryDetail(record.id)}>
          查看
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: "new",
            label: "新建筛选",
            children: (
              <>
                <Card title="步骤一：设置岗位描述（JD）" style={{ marginBottom: 24 }}>
                  <Space direction="vertical" style={{ width: "100%" }} size="middle">
                    <Select
                      value={jdMode}
                      onChange={(val) => {
                        setJdMode(val);
                        setSelectedJdId(null);
                      }}
                      style={{ width: 220 }}
                      options={[
                        { label: "从JD列表选择", value: "select" },
                        { label: "手动填写JD", value: "manual" },
                        { label: "上传JD文件", value: "upload" },
                      ]}
                    />

                    {jdMode === "select" && (
                      <Select
                        showSearch
                        placeholder="请选择岗位"
                        style={{ width: "100%" }}
                        value={selectedJdId}
                        onChange={setSelectedJdId}
                        options={jds.map((jd) => ({
                          label: jd.title,
                          value: jd.id,
                        }))}
                        filterOption={(input, option) =>
                          option.label
                            .toLowerCase()
                            .includes(input.toLowerCase())
                        }
                      />
                    )}

                    {jdMode === "manual" && (
                      <TextArea
                        rows={6}
                        placeholder="请在此粘贴或输入岗位描述（JD）..."
                        value={manualJd}
                        onChange={(e) => setManualJd(e.target.value)}
                      />
                    )}

                    {jdMode === "upload" && (
                      <Upload
                        beforeUpload={(file) => {
                          setJdFile(file);
                          return false;
                        }}
                        maxCount={1}
                        onRemove={() => setJdFile(null)}
                      >
                        <Button icon={<UploadOutlined />}>
                          上传JD文件（支持PDF/Word/TXT）
                        </Button>
                      </Upload>
                    )}
                  </Space>
                </Card>

                <Card title="步骤二：上传候选人简历" style={{ marginBottom: 24 }}>
                  <div style={{ maxHeight: 320, overflow: "auto" }}>
                    <Dragger
                      multiple
                      beforeUpload={() => false}
                      onChange={({ fileList }) => setResumeFiles(fileList)}
                      fileList={resumeFiles}
                      accept=".pdf,.doc,.docx,.txt"
                    >
                      <p className="ant-upload-drag-icon">
                        <InboxOutlined />
                      </p>
                      <p className="ant-upload-text">
                        点击或拖拽简历文件到此区域上传
                      </p>
                      <p className="ant-upload-hint">
                        支持 PDF、Word、TXT 格式，可上传多份简历
                      </p>
                    </Dragger>
                  </div>
                </Card>

                <div style={{ textAlign: "center", marginBottom: 24 }}>
                  <Button
                    type="primary"
                    size="large"
                    icon={<SearchOutlined />}
                    loading={loading}
                    onClick={startScreening}
                    disabled={
                      screening && screening.status === "processing"
                    }
                  >
                    {loading ? "正在筛选..." : "开始筛选"}
                  </Button>
                </div>

                {screening && (
                  <Card title="筛选结果">
                    {screening.status === "processing" && (
                      <div style={{ textAlign: "center", padding: 32 }}>
                        <Spin
                          size="large"
                          tip="AI正在分析简历，请稍候..."
                        />
                      </div>
                    )}
                    <Table
                      columns={columns}
                      dataSource={screening.candidates || []}
                      rowKey="id"
                      pagination={false}
                    />
                  </Card>
                )}
              </>
            ),
          },
          {
            key: "history",
            label: "历史记录",
            children: (
              <Table
                columns={historyColumns}
                dataSource={history}
                rowKey="id"
                pagination={{ pageSize: 10 }}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
