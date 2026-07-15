#!/bin/bash
# YouTube 下載引擎
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
URL="$1"
OUTPUT_DIR="/Users/tesla/Movies"

yt-dlp --no-mtime --embed-metadata --embed-thumbnail --geo-bypass \
       -f "bestvideo[height<=1080][fps<=60]+bestaudio/best[height<=1080]" \
       --merge-output-format mp4 \
       --cookies-from-browser safari \
       --no-cache-dir \
       -o "$OUTPUT_DIR/%(title)s.%(ext)s" "$URL"

exit $?
