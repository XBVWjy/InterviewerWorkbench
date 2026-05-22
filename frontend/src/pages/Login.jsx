import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, Input, Button, message, Typography } from "antd";
import { UserOutlined } from "@ant-design/icons";
import { authAPI } from "../api";

const { Title } = Typography;

export default function Login() {
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async () => {
    const trimmed = username.trim();
    if (trimmed.length < 2 || trimmed.length > 4) {
      message.error("用户名必须是2-4个汉字");
      return;
    }
    if (!/^[一-鿿]{2,4}$/.test(trimmed)) {
      message.error("用户名必须是2-4个汉字");
      return;
    }
    setLoading(true);
    try {
      const res = await authAPI.login(trimmed);
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("username", res.data.username);
      message.success(`欢迎，${res.data.username}！`);
      navigate("/");
    } catch (err) {
      message.error(err.response?.data?.detail || "登录失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      }}
    >
      <Card
        style={{
          width: 400,
          boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
          borderRadius: 12,
        }}
      >
        <Title level={2} style={{ textAlign: "center", marginBottom: 32 }}>
          简历筛选大师
        </Title>
        <div style={{ marginBottom: 20 }}>
          <Input
            size="large"
            prefix={<UserOutlined />}
            placeholder="请输入您的姓名（2-4个汉字）"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onPressEnter={handleLogin}
            maxLength={4}
          />
        </div>
        <Button
          type="primary"
          size="large"
          block
          loading={loading}
          onClick={handleLogin}
        >
          登录
        </Button>
      </Card>
    </div>
  );
}
