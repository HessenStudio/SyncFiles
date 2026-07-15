#!/bin/bash
# AI 影片終極修復腳本 (Real-ESRGAN + Metal GPU) - M4 優化版
# 核心邏輯：拆分 -> AI 重構 -> 合併音訊

echo "🚀 AI 影片專家已啟動 (檢測到 Apple Silicon)..."

if [ "$#" -eq 0 ]; then
    echo "使用方式: $0 <影片檔案1> <影片檔案2> ..."
    exit 0
fi

AI_ROOT="/Users/tesla/Apps-Dev/realesrgan-ai"
AI_BIN="./realesrgan-ncnn-vulkan"
TMP_DIR="/tmp/ai_enhance_work"

# 確保路徑存在
if [[ ! -d "$AI_ROOT" ]]; then
    echo "❌ 錯誤：找不到 AI 目錄於 $AI_ROOT"
    exit 1
fi

export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

for input in "$@"; do
    if [[ ! -f "$input" ]]; then
        echo "❌ 找不到輸入檔案: $input"
        continue
    fi
    
    # 轉換為絕對路徑，防止切換目錄後找不到檔案
    input_abs=$(realpath "$input")
    dir=$(dirname "$input_abs")
    base=$(basename "$input_abs")
    filename="${base%.*}"
    output="$dir/${filename}_AI_RECONSTRUCTED.mp4"

    echo "🤖 啟動 AI 引擎處理: $base"
    
    # 建立臨時資料夾
    rm -rf "$TMP_DIR"
    mkdir -p "$TMP_DIR/frames" "$TMP_DIR/enhanced"

    # 1. 獲取原始幀率
    fps=$(ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of default=noprint_wrappers=1:nokey=1 "$input_abs")
    echo "📊 偵測到幀率: $fps"

    echo "🎞️ 第一階段：正在拆解影片幀..."
    ffmpeg -hide_banner -loglevel error -i "$input_abs" -q:v 2 "$TMP_DIR/frames/f%08d.jpg"
    
    frame_count=$(ls "$TMP_DIR/frames" | wc -l)
    echo "📸 已拆解 $frame_count 張圖片"

    if [ "$frame_count" -eq 0 ]; then
        echo "❌ 錯誤：未能拆解任何幀。"
        continue
    fi

    echo "🧠 第二階段：AI 正在重構細節 (正在利用 Apple M4 GPU)..."
    
    # 【關鍵修正】：進入 AI 目錄執行，確保它能找到 models 資料夾
    cd "$AI_ROOT" || exit
    "$AI_BIN" -i "$TMP_DIR/frames" -o "$TMP_DIR/enhanced" -n realesrgan-x4plus -s 2 -f jpg -t 128 -g 0
    
    enhanced_count=$(ls "$TMP_DIR/enhanced" | wc -l)
    echo "✨ AI 已強化 $enhanced_count 張圖片"

    if [ "$enhanced_count" -eq 0 ]; then
        echo "❌ 錯誤：AI 引擎執行失敗，請檢查權限或空間。"
        continue
    fi

    echo "🔗 第三階段：正在重新封裝高品質影片..."
    ffmpeg -hide_banner -y -r "$fps" -i "$TMP_DIR/enhanced/f%08d.jpg" \
        -i "$input_abs" -map 0:v -map 1:a? \
        -c:v h264_videotoolbox -b:v 20M \
        -c:a aac -b:a 256k -movflags +faststart "$output"

    if [[ $? -eq 0 && -f "$output" ]]; then
        echo "✅ AI 修復完成！檔案位於: $output"
        osascript -e "display notification \"$base AI 修復完成\" with title \"AI 影片專家\""
    else
        echo "❌ 錯誤：封裝影片失敗。"
    fi

    # 清理臨時檔案
    rm -rf "$TMP_DIR"
done
