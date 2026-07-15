#!/bin/bash
# 影片畫質極致優化 (ULTRA 版)
# 核心邏輯：智慧去失真 -> 高級降噪 -> 智慧重構升頻 -> 多頻段銳化 -> 影調重塑

export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

for input in "$@"; do
    [[ ! -f "$input" ]] && continue
    
    dir=$(dirname "$input")
    base=$(basename "$input")
    filename="${base%.*}"
    output="$dir/${filename}_ULTRA_Enhanced.mp4"

    echo "💎 正在執行 ULTRA 級影調修復: $base"

    # 濾鏡鏈深度解析：
    # 1. fspp=5: 靈活智慧後處理，專門修復影片壓縮後的方塊失真，保留紋理。
    # 2. hqdn3d: 輕微降噪，為銳化做準備。
    # 3. scale: 使用 lanczos + 智慧修正。
    # 4. unsharp: 大範圍輪廓強化 (7:7:1.2)。
    # 5. cas: 小範圍細節重疊強化 (0.8)。
    # 6. curves: 強力對比預設，模仿電影感的 S 型曲線，增加畫面深度。
    # 7. gradfun: 防止銳化後出現色彩斷層 (banding)。
    
    filter_chain="fspp=5, \
                  hqdn3d=1.5:1.5:4:4, \
                  scale=1920:-2:flags=lanczos, \
                  unsharp=7:7:1.0:7:7:0.0, \
                  cas=0.8, \
                  curves=strong_contrast, \
                  gradfun=1.2"

    ffmpeg -hide_banner -i "$input" \
        -vf "$filter_chain" \
        -c:v hevc_videotoolbox \
        -allow_sw 1 \
        -b:v 15M \
        -profile:v main \
        -tag:v hvc1 \
        -c:a aac -b:a 256k \
        -movflags +faststart \
        -y "$output"

    if [[ $? -eq 0 ]]; then
        echo "✨ ULTRA 修復完成: $output"
        osascript -e "display notification \"$base 已完成 ULTRA 級修復\" with title \"影片大師\""
    else
        echo "❌ 失敗: $base"
    fi
done
