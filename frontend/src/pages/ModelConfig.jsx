import React, { useState, useEffect } from "react";
import {
  Card,
  Form,
  Input,
  Select,
  Button,
  message,
  Typography,
  Spin,
} from "antd";
import { configAPI } from "../api";

const { Paragraph } = Typography;

export default function ModelConfig() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const res = await configAPI.get();
      form.setFieldsValue(res.data);
    } catch {
      message.error("加载配置失败");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (values) => {
    setSaving(true);
    try {
      await configAPI.update(values);
      message.success("保存成功");
    } catch {
      message.error("保存失败");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: 60 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <Card title="大模型配置">
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSave}
        initialValues={{
          api_base_url:
            "https://hk-intra-paas.transsion.com/tranai-proxy/v1",
          model_name: "gemini-3.1-flash-lite",
        }}
      >
        <Form.Item
          label="API Base URL"
          name="api_base_url"
          rules={[{ required: true, message: "请输入API Base URL" }]}
        >
          <Input placeholder="https://hk-intra-paas.transsion.com/tranai-proxy/v1" />
        </Form.Item>

        <Form.Item label="API Key" name="api_key">
          <Input.Password placeholder="请输入API Key" />
        </Form.Item>

        <Form.Item
          label="模型名称"
          name="model_name"
          rules={[{ required: true, message: "请选择模型" }]}
        >
          <Select
            options={[
              {
                label: "gemini-3.1-flash-lite",
                value: "gemini-3.1-flash-lite",
              },
              {
                label: "gemini-3.1-pro-thinking-high",
                value: "gemini-3.1-pro-thinking-high",
              },
            ]}
          />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={saving}>
            保存配置
          </Button>
        </Form.Item>
      </Form>

      <Card
        title="配置说明"
        size="small"
        style={{ marginTop: 16, background: "#fafafa" }}
      >
        <Paragraph type="secondary" style={{ margin: 0 }}>
          API Base URL 和 API Key 由您的企业大模型服务平台提供。模型选择影响评估质量和响应速度：
          gemini-3.1-flash-lite 响应较快适合日常筛选，gemini-3.1-pro-thinking-high
          推理能力更强适合深度评估。
        </Paragraph>
      </Card>
    </Card>
  );
}
