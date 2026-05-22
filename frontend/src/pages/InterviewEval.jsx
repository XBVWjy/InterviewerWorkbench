import React, { useState, useEffect } from "react";
import {
  Card,
  Input,
  Button,
  Table,
  Tag,
  Typography,
  message,
  Modal,
  Tabs,
} from "antd";
import { SendOutlined, EyeOutlined } from "@ant-design/icons";
import { evaluationAPI } from "../api";

const { TextArea } = Input;
const { Title, Paragraph } = Typography;

export default function InterviewEval() {
  const [candidateName, setCandidateName] = useState("");
  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const res = await evaluationAPI.list();
      setHistory(res.data);
    } catch {
      // ignore
    }
  };

  const handleEvaluate = async () => {
    if (!candidateName.trim()) {
      message.error("请输入候选人姓名");
      return;
    }
    if (!transcript.trim()) {
      message.error("请输入面试文字记录");
      return;
    }
    setLoading(true);
    try {
      const res = await evaluationAPI.create({
        candidate_name: candidateName.trim(),
        interview_transcript: transcript,
      });
      setResult(res.data);
      message.success("评估完成！");
      loadHistory();
    } catch (err) {
      message.error(err.response?.data?.detail || "评估失败");
    } finally {
      setLoading(false);
    }
  };

  const historyColumns = [
    { title: "候选人", dataIndex: "candidate_name", key: "name" },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      width: 100,
      render: (s) => {
        const map = {
          completed: <Tag color="success">已完成</Tag>,
          failed: <Tag color="error">失败</Tag>,
          processing: <Tag color="processing">处理中</Tag>,
        };
        return map[s] || s;
      },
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
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => {
            Modal.info({
              title: `${record.candidate_name} - 面试评估`,
              width: 800,
              content: (
                <div>
                  <Title level={5}>面试记录</Title>
                  <Paragraph
                    style={{
                      whiteSpace: "pre-wrap",
                      maxHeight: 200,
                      overflow: "auto",
                      background: "#fafafa",
                      padding: 12,
                      borderRadius: 4,
                    }}
                  >
                    {record.interview_transcript}
                  </Paragraph>
                  <Title level={5}>AI评估结果</Title>
                  <Paragraph style={{ whiteSpace: "pre-wrap" }}>
                    {record.ai_evaluation}
                  </Paragraph>
                </div>
              ),
            });
          }}
        >
          查看
        </Button>
      ),
    },
  ];

  return (
    <Tabs
      defaultActiveKey="new"
      items={[
        {
          key: "new",
          label: "新建评估",
          children: (
            <div>
              <Card title="面试结果评估" style={{ marginBottom: 24 }}>
                <div style={{ marginBottom: 16 }}>
                  <Input
                    placeholder="候选人姓名"
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    style={{ marginBottom: 16 }}
                  />
                  <TextArea
                    rows={12}
                    placeholder="请粘贴面试过程中的文字记录..."
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                  />
                </div>
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  loading={loading}
                  onClick={handleEvaluate}
                  block
                >
                  提交评估
                </Button>
              </Card>

              {result && (
                <Card title={`评估结果：${result.candidate_name}`}>
                  {result.status === "processing" && (
                    <div style={{ textAlign: "center", padding: 16 }}>
                      评估中...
                    </div>
                  )}
                  <Paragraph style={{ whiteSpace: "pre-wrap" }}>
                    {result.ai_evaluation}
                  </Paragraph>
                </Card>
              )}
            </div>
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
  );
}
