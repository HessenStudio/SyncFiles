#!/bin/bash

# 設定路徑
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

# 檢查必要工具 yt-dlp
if ! command -v yt-dlp &> /dev/null; then
    osascript -e 'display notification "請先安裝 yt-dlp (brew install yt-dlp)" with title "找不到下載工具"'
    exit 1
fi

# 預設下載路徑
DOWNLOAD_DIR="/Users/tesla/Music"
mkdir -p "$DOWNLOAD_DIR"

for url in "$@"; do
    if [[ -n "$url" ]]; then
        title=$(yt-dlp --get-title "$url" 2>/dev/null)
        osascript -e "display notification \"正在提取音訊：$title\" with title \"YouTube 音訊下載開始\""

        # 下載並轉為 MP3 (128kbps)
        yt-dlp -x --audio-format mp3 --audio-quality 128k \
            --no-mtime \
            -o "$DOWNLOAD_DIR/%(title)s.%(ext)s" \
            "$url"

        if [ $? -eq 0 ]; then
            osascript -e "display notification \"$title\" with title \"音訊下載成功！\""
        else
            osascript -e "display notification \"下載失敗\" with title \"錯誤\""
        fi
    fi
done
