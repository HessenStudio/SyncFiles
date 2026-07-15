#!/bin/bash
# ==========================================
# 影片下載一鍵通 (One-Click Video DL)
# ==========================================

# 環境變量
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
VIDGET_DIR="/Users/tesla/Apps-Dev/video-download"

# 檢查 Python
if ! command -v python3 &> /dev/null; then
    osascript -e "display notification \"未找到 python3，請先安裝\" with title \"下載失敗\""
    exit 1
fi

# 執行 Vidget
cd "$VIDGET_DIR" || exit 1
python3 main.py "$@"

# 檢查退出狀態
if [ $? -eq 0 ]; then
    # 成功通常由 Python 腳本內部 log 或 osascript 處理 (這裡可以加一個最終通知)
    :
else
    # 失敗時通知
    osascript -e "display notification \"下載失敗，請檢查 URL 或剪貼簿\" with title \"Vidget\""
fi
