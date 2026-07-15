#!/bin/bash
# X (Twitter) 下載引擎
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
URL="$1"
OUTPUT_DIR="/Users/tesla/Movies"
LOG_FILE="$OUTPUT_DIR/logs/x_dl.log"

# 第一階段：高級匿名模式 (防止沙盒權限干擾)
yt-dlp --no-mtime --embed-metadata --embed-thumbnail --geo-bypass \
       --referer "https://x.com/" --no-cache-dir --no-part \
       --socket-timeout 20 --retries 3 \
       -f "best" -o "$OUTPUT_DIR/%(title)s.%(ext)s" "$URL" >> "$LOG_FILE" 2>&1

if [ $? -eq 0 ]; then exit 0; fi

# 第二階段：Safari Cookie 備用 (如果權限允許)
yt-dlp --cookies-from-browser safari --no-check-certificate --no-part \
       -f "best" -o "$OUTPUT_DIR/%(title)s.%(ext)s" "$URL" >> "$LOG_FILE" 2>&1

exit $?
