# scripts/setup-docker-data.sh
# Script khởi tạo thư mục data cho Docker volume lần đầu tiên
# Chạy trên máy host trước khi `docker compose up`

#!/bin/bash
set -e

DATA_DIR="${1:-$HOME/.onyx-zalo-bot}"
CRED_DIR="$DATA_DIR/credentials"

echo "📁 Khởi tạo thư mục data tại: $DATA_DIR"
mkdir -p "$CRED_DIR"
chmod 700 "$CRED_DIR"

if [ ! -f "$DATA_DIR/config.json" ]; then
  echo "⚠️  Chưa có config.json. Hãy chạy: npm run setup"
  echo "   Config sẽ được lưu tại: $DATA_DIR/config.json"
else
  echo "✅ Đã có config.json"
fi

echo ""
echo "📋 Bước tiếp theo:"
echo "   1. Chạy npm run setup (nếu chưa có config.json)"
echo "   2. Chạy npm run login (nếu chưa có credentials)"
echo "   3. docker compose ... up -d"
