#!/bin/bash

# 設定路徑
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

# 檢查必要工具
if ! command -v ffmpeg &> /dev/null; then
    osascript -e 'display notification "找不到 ffmpeg" with title "音訊提取失敗"'
    exit 1
fi

for input_file in "$@"; do
    if [[ -f "$input_file" ]]; then
        dir=$(dirname "$input_file")
        base=$(basename "$input_file")
        filename="${base%.*}"
        output_file="$dir/${filename}.mp3"

        # --- 執行音訊提取 (Podcast 級別優化) ---
        # -vn: 停用影片流，只提取音訊
        # -acodec libmp3lame: 使用 MP3 編碼器
        # -b:a 128k: 設定位元率為 128kbps (適合播客，平衡體積與聽感)
        # -ar 44100: 設定採樣率為 44.1kHz (標準音質)
        # -map_metadata 0: 保留原始影片的元數據 (如標題、日期等)
        
        taskpolicy -c background ffmpeg -i "$input_file" \
            -vn \
            -acodec libmp3lame \
            -b:a 128k \
            -ar 44100 \
            -map_metadata 0 \
            -y "$output_file"

        if [ $? -eq 0 ]; then
            new_size=$(du -h "$output_file" | cut -f1)
            osascript -e "display notification \"提取完成：$new_size (128kbps)\" with title \"音訊提取成功！\""
        else
            osascript -e "display notification \"處理 $base 失敗\" with title \"錯誤\""
        fi
    fi
done
