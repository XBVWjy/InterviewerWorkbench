import React from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { Layout, Menu, Button, Typography } from "antd";
import {
  FileSearchOutlined,
  AuditOutlined,
  SettingOutlined,
  UnorderedListOutlined,
  MessageOutlined,
  LogoutOutlined,
} from "@ant-design/icons";

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const menuItems = [
  { key: "/screening", icon: <FileSearchOutlined />, label: "简历筛选" },
  { key: "/evaluation", icon: <AuditOutlined />, label: "面试结果评估" },
  { key: "/jds", icon: <UnorderedListOutlined />, label: "JD列表" },
  { key: "/prompts", icon: <MessageOutlined />, label: "Prompt管理" },
  { key: "/config", icon: <SettingOutlined />, label: "大模型配置" },
];

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const username = localStorage.getItem("username") || "";

  const selectedKey =
    menuItems.find((item) => location.pathname.startsWith(item.key))?.key ||
    "/screening";

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    navigate("/login");
  };

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider width={220} theme="dark">
        <div style={{ padding: "20px 16px", textAlign: "center" }}>
          <Text
            strong
            style={{ color: "#fff", fontSize: 18, whiteSpace: "nowrap" }}
          >
            简历筛选大师
          </Text>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: "#fff",
            padding: "0 24px",
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
            zIndex: 1,
          }}
        >
          <Text style={{ marginRight: 16 }}>当前用户：{username}</Text>
          <Button
            type="text"
            icon={<LogoutOutlined />}
            onClick={handleLogout}
          >
            退出
          </Button>
        </Header>
        <Content
          style={{
            margin: 24,
            padding: 24,
            background: "#fff",
            borderRadius: 8,
            minHeight: 280,
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
