#!/bin/bash
# TikTok 下載引擎
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
URL="$1"
OUTPUT_DIR="/Users/tesla/Movies"
LOG_FILE="$OUTPUT_DIR/logs/tiktok_dl.log"

# 第一策略：桌面 Chrome 模擬
yt-dlp --no-mtime --embed-metadata --embed-thumbnail --geo-bypass \
       --no-playlist --referer "https://www.tiktok.com/" \
       --user-agent "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36" \
       --add-header "Accept-Language:zh-TW,zh;q=0.9" \
       --no-cache-dir --no-part \
       -o "$OUTPUT_DIR/%(title)s.%(ext)s" "$URL" >> "$LOG_FILE" 2>&1

if [ $? -eq 0 ]; then exit 0; fi

# 第二策略：手機版 UA 備用
yt-dlp -f "best" --no-check-certificate --no-cookies --no-part \
       --user-agent "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X)" \
       -o "$OUTPUT_DIR/TK_Backup_%(id)s.%(ext)s" "$URL" >> "$LOG_FILE" 2>&1

exit $?
