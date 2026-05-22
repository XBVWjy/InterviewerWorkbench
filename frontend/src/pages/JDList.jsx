import React, { useState, useEffect } from "react";
import {
  Card,
  Table,
  Button,
  Modal,
  Input,
  Space,
  message,
  Popconfirm,
  Typography,
} from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";
import { jdAPI } from "../api";

const { TextArea } = Input;
const { Paragraph } = Typography;

export default function JDList() {
  const [jds, setJds] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingJd, setEditingJd] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadJDs();
  }, []);

  const loadJDs = async () => {
    try {
      const res = await jdAPI.list();
      setJds(res.data);
    } catch {
      message.error("加载JD列表失败");
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !description.trim()) {
      message.error("岗位名称和描述不能为空");
      return;
    }
    setSaving(true);
    try {
      if (editingJd) {
        await jdAPI.update(editingJd.id, {
          title: title.trim(),
          description: description.trim(),
        });
        message.success("更新成功");
      } else {
        await jdAPI.create({
          title: title.trim(),
          description: description.trim(),
        });
        message.success("创建成功");
      }
      setModalVisible(false);
      loadJDs();
    } catch {
      message.error("操作失败");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await jdAPI.delete(id);
      message.success("删除成功");
      loadJDs();
    } catch {
      message.error("删除失败");
    }
  };

  const openCreate = () => {
    setEditingJd(null);
    setTitle("");
    setDescription("");
    setModalVisible(true);
  };

  const openEdit = (jd) => {
    setEditingJd(jd);
    setTitle(jd.title);
    setDescription(jd.description);
    setModalVisible(true);
  };

  const columns = [
    { title: "ID", dataIndex: "id", key: "id", width: 60 },
    { title: "岗位名称", dataIndex: "title", key: "title", width: 200 },
    {
      title: "JD描述",
      dataIndex: "description",
      key: "description",
      render: (text) => (
        <Paragraph ellipsis={{ rows: 2 }} style={{ margin: 0 }}>
          {text}
        </Paragraph>
      ),
    },
    {
      title: "创建时间",
      dataIndex: "created_at",
      key: "time",
      width: 170,
      render: (t) => new Date(t).toLocaleString(),
    },
    {
      title: "操作",
      key: "action",
      width: 150,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => openEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该JD吗？"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card
        title="JD列表"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={openCreate}
          >
            新建JD
          </Button>
        }
      >
        <Table
          columns={columns}
          dataSource={jds}
          rowKey="id"
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal
        title={editingJd ? "编辑JD" : "新建JD"}
        open={modalVisible}
        onOk={handleSave}
        onCancel={() => setModalVisible(false)}
        confirmLoading={saving}
        width={700}
        destroyOnClose
      >
        <div style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8 }}>岗位名称</div>
          <Input
            placeholder="例如：高级前端工程师"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <div style={{ marginBottom: 8 }}>JD描述</div>
          <TextArea
            rows={10}
            placeholder="请粘贴岗位描述..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
