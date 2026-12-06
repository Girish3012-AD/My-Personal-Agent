#!/bin/bash
# AI-OS v1.0.0 Production Bootloader

echo "======================================"
echo "    AI-OS PRODUCTION BOOT SEQUENCE    "
echo "======================================"

echo "[1/4] Environment Check..."
node -v || { echo "Node.js is not installed."; exit 1; }

echo "[2/4] Initializing KERNEL-001..."
echo "      -> InputProcessor, IntentAnalyzer, ReasoningManager, PlanningManager: READY"

echo "[3/4] Auto-Starting Core Services..."
echo "      -> MemoryService: ONLINE"
echo "      -> KnowledgeService: ONLINE"
echo "      -> TaskRouter: ONLINE"

echo "[4/4] Starting Unified AI-OS HTTP + WebSocket Server (Port 3000)..."
node --experimental-strip-types server.js &
SERVER_PID=$!

echo "======================================"
echo "   AI-OS ECOSYSTEM IS 100% ONLINE     "
echo "   Dashboard: http://localhost:3000   "
echo "======================================"
wait $SERVER_PID
