#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "=================================="
echo "  简历筛选大师 - 启动脚本"
echo "=================================="

# ── Backend ──
echo ""
echo "[1/3] 安装后端依赖..."
cd "$ROOT_DIR/backend"
pip install -r requirements.txt --break-system-packages -q 2>/dev/null || pip install -r requirements.txt -q

echo "[2/3] 启动后端服务 (port 8000)..."
cd "$ROOT_DIR/backend"
uvicorn main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

# ── Frontend dev server ──
echo "[3/3] 安装前端依赖并启动开发服务器 (port 5173)..."
cd "$ROOT_DIR/frontend"
npm install --silent 2>/dev/null || npm install
npm run dev &
FRONTEND_PID=$!

echo ""
echo "=================================="
echo "  启动完成！"
echo "  后端: http://localhost:8000"
echo "  前端: http://localhost:5173"
echo "  API文档: http://localhost:8000/docs"
echo "=================================="
echo ""
echo "按 Ctrl+C 停止所有服务"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" SIGINT SIGTERM
wait
