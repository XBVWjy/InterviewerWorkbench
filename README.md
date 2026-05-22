# 简历筛选大师

基于 AI 大模型的简历筛选与面试评估工具。

## 功能

- **简历筛选**：根据 JD 自动评估多份候选人简历，输出匹配度评分、亮点、风险、面试问题
- **面试评估**：输入面试文字记录，AI 综合评估候选人是否推荐入职
- **JD 管理**：管理岗位描述库，支持手动输入和文件上传
- **大模型配置**：自定义 API Base URL、API Key、模型选择
- **多用户隔离**：按用户名登录，数据完全隔离

## 技术栈

- 后端：Python 3.10+ / FastAPI / SQLAlchemy / SQLite
- 前端：React 18 / Vite / Ant Design 5
- AI 调用：OpenAI 兼容 API（支持 Gemini 等模型）

## 快速启动

### 方式一：开发模式（推荐）

```bash
# 1. 安装后端依赖并启动
cd backend
pip install -r requirements.txt --break-system-packages
uvicorn main:app --host 0.0.0.0 --port 8000

# 2. 安装前端依赖并启动（新终端窗口）
cd frontend
npm install
npm run dev
```

前端开发服务器运行在 http://localhost:5173，自动代理 API 请求到后端 8000 端口。

### 方式二：一键启动

```bash
bash start.sh
```

### 方式三：生产部署

```bash
# 构建前端
cd frontend
npm install
npm run build

# 启动后端（自动托管前端静态文件）
cd ../backend
pip install -r requirements.txt --break-system-packages
uvicorn main:app --host 0.0.0.0 --port 8000
```

访问 http://your-server:8000 即可使用。

## 使用流程

1. 打开页面，输入姓名（2-4个汉字）登录
2. 进入「大模型配置」，填写 API Key（API Base URL 和模型名称已有默认值）
3. 在「JD列表」中创建岗位描述
4. 在「简历筛选」中选择 JD、上传简历、点击「开始筛选」
5. 等待 AI 分析完成，查看结构化评估结果
6. 候选人通过面试后，在「面试结果评估」中输入面谈记录获取入职建议

## 项目结构

```
├── backend/
│   ├── main.py              # FastAPI 入口
│   ├── database.py           # SQLite 配置
│   ├── models.py             # ORM 模型
│   ├── schemas.py            # Pydantic 请求/响应模型
│   ├── routers/              # API 路由
│   │   ├── auth.py           # 用户登录
│   │   ├── jds.py            # JD CRUD
│   │   ├── screenings.py     # 简历筛选（异步任务）
│   │   ├── evaluations.py    # 面试评估
│   │   └── config.py         # 模型配置
│   ├── services/
│   │   ├── resume_parser.py  # PDF/DOCX/TXT 文本提取
│   │   └── ai_service.py     # AI 提示词构造
│   └── uploads/              # 上传文件存储
├── frontend/
│   └── src/
│       ├── App.jsx           # 路由配置
│       ├── api/index.js      # API 调用层
│       ├── components/
│       │   └── AppLayout.jsx  # 侧边栏布局
│       └── pages/
│           ├── Login.jsx      # 登录页
│           ├── Screening.jsx  # 简历筛选页
│           ├── InterviewEval.jsx  # 面试评估页
│           ├── JDList.jsx     # JD管理页
│           └── ModelConfig.jsx # 模型配置页
└── start.sh                   # 一键启动脚本
```
