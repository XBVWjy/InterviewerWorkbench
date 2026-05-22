import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ConfigProvider } from "antd";
import zhCN from "antd/locale/zh_CN";
import Login from "./pages/Login";
import AppLayout from "./components/AppLayout";
import Screening from "./pages/Screening";
import InterviewEval from "./pages/InterviewEval";
import JDList from "./pages/JDList";
import Prompts from "./pages/Prompts";
import ModelConfig from "./pages/ModelConfig";

function PrivateRoute({ children }) {
  const token = localStorage.getItem("token");
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <ConfigProvider locale={zhCN}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <AppLayout />
              </PrivateRoute>
            }
          >
            <Route index element={<Navigate to="/screening" replace />} />
            <Route path="screening" element={<Screening />} />
            <Route path="evaluation" element={<InterviewEval />} />
            <Route path="jds" element={<JDList />} />
            <Route path="prompts" element={<Prompts />} />
            <Route path="config" element={<ModelConfig />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}
