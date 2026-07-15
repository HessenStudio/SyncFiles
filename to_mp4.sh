#!/bin/bash
# 萬用 MP4 轉換器 (智慧切換模式)
# 優先嘗試無損複製，失敗則調用 Mac 硬體加速轉碼

export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

LOG_FILE="/tmp/to_mp4_debug.log"
echo "--- 任務啟動 $(date) ---" > "$LOG_FILE"

for input in "$@"; do
    # 轉換為絕對路徑，處理外接硬碟常用的掛載點
    input_abs=$(realpath "$input" 2>/dev/null || echo "$input")
    
    if [[ ! -f "$input_abs" ]]; then
        echo "❌ 找不到檔案或權限不足: $input_abs" >> "$LOG_FILE"
        continue
    fi
    
    dir=$(dirname "$input_abs")
    base=$(basename "$input_abs")
    filename="${base%.*}"
    extension="${base##*.}"
    output="$dir/${filename}.mp4"

    echo "正在處理: $base" >> "$LOG_FILE"
    echo "📍 絕對路徑: $input_abs" >> "$LOG_FILE"

    # 檢查目標目錄是否可寫 (針對外接硬碟)
    if [[ ! -w "$dir" ]]; then
        echo "❌ 錯誤：沒有目錄的寫入權限: $dir" >> "$LOG_FILE"
        echo "💡 請在 [系統設定 > 隱私權與安全性 > 完整磁碟存取權] 中開啟 [捷徑] 的權限。" >> "$LOG_FILE"
        continue
    fi
# 策略 1: 嘗試智慧封裝
# 加入 -tag:v hvc1 確保 HEVC 在 macOS 下能預覽
ffmpeg -hide_banner -loglevel error -i "$input_abs" \
    -map 0:v -map 0:a? -sn \
    -c:v copy -tag:v hvc1 -c:a aac -movflags +faststart "$output" -y </dev/null >> "$LOG_FILE" 2>&1

result_code=$?
if [[ $result_code -eq 0 && -s "$output" ]]; then
    echo "✅ 極速轉換成功: $base" >> "$LOG_FILE"
else
    echo "⚠️ 極速封裝失敗，嘗試相容性轉碼..." >> "$LOG_FILE"
    rm -f "$output" 2>/dev/null

    # 策略 2: 硬體加速轉碼，強制 yuv420p 提高相容性
    ffmpeg -hide_banner -loglevel warning -i "$input_abs" \
        -map 0:v -map 0:a? -sn \
        -c:v h264_videotoolbox -pix_fmt yuv420p -b:v 5000k \
        -c:a aac -b:a 128k \
        -movflags +faststart "$output" -y </dev/null >> "$LOG_FILE" 2>&1
...
            
        if [[ $? -eq 0 && -s "$output" ]]; then
            echo "✅ 轉碼成功: $base" >> "$LOG_FILE"
        else
            echo "❌ 轉換失敗: $base" >> "$LOG_FILE"
        fi
    fi
done

# 發送 macOS 通知
osascript -e "display notification \"影片轉換任務已完成\" with title \"To MP4 轉換器\""
