#!/bin/zsh
# ==============================================================================
# 腳本名稱：wallpaper_3v_to_169.sh
# 使用場景：macOS 快捷指令 (Shortcuts) - Finder 右鍵「快速動作」入口
# 核心功能：將 3 張豎屏圖片拼接為一張 2560x1440 (16:9) 的壁紙
# 預處理邏輯：自動縮放至統一高度，並從中心裁切寬度以適配比例
# ==============================================================================

# 1. 環境初始化
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"

# 檢查核心依賴
if ! command -v magick &> /dev/null; then
    osascript -e 'display notification "請安裝 ImageMagick (brew install imagemagick)" with title "⚠️ 環境缺失"'
    exit 1
fi

# 2. 參數檢查
if [[ $# -ne 3 ]]; then
    osascript -e 'display alert "❌ 需要選取 3 張圖片" message "該功能專為 3 張圖片設計，請重新選取。" as critical'
    exit 0
fi

# 獲取第一張圖片的目錄作為輸出目標
OUTPUT_DIR="$(dirname "$1")"
[[ ! -w "$OUTPUT_DIR" ]] && OUTPUT_DIR="$HOME/Desktop"

# 3. 建立臨時工作空間
TEMP_WS=$(mktemp -d -t wallpaper_3v_XXXXXXXX)
cd "$TEMP_WS" || exit 1

# 4. 執行拼接邏輯
{
    echo "🔍 正在分析圖片尺寸..."
    local img_info=$(magick identify -format "%w %h\n" "$@")
    
    # 使用 Python 計算動態尺寸與 16:9 目標
    local params=$(python3 <<EOF
import sys

lines = """$img_info""".strip().split('\n')
imgs = [list(map(int, l.split())) for l in lines]

# 為了保留最高品質且完全不裁切高度，取三張圖中的最小高度作為基準
target_h = min(h for w, h in imgs)
# 根據 16:9 計算壁紙的總寬度
target_w = int(target_h * 16 / 9)

print(f"{target_h} {target_w}")
EOF
)
    
    local h=$(echo $params | cut -d' ' -f1)
    local w=$(echo $params | cut -d' ' -f2)
    local output_file="wallpaper_result.png"

    echo "🎨 正在生成壁紙 (高度優先模式): ${w}x${h}..."

    # 邏輯說明：
    # 1. 將三張圖都縮放到統一高度 h (不加 ^ 符號，保證高度精確等於 h)
    # 2. 橫向拼接 (+append)
    # 3. 建立一個 16:9 的畫布，背景為拼接圖的模糊版本（防止黑邊）
    # 4. 將拼接好的三圖條帶置於中心
    magick \
        \( "$1" "$2" "$3" -resize "x${h}" +append \) \
        \( -clone 0 -resize "${w}x${h}^" -blur 0x30 -modulate 80 \) \
        -swap 0,1 -gravity center -composite -extent "${w}x${h}" "$output_file"

} > wallpaper_run.log 2>&1

# 5. 移交結果並清理
if [[ -f "wallpaper_result.png" ]]; then
    final_name="Wallpaper_Stitched_$(date +%Y%m%d_%H%M%S).png"
    mv "wallpaper_result.png" "$OUTPUT_DIR/$final_name"
    
    # 成功通知
    osascript -e "display notification \"壁紙已儲存至：${OUTPUT_DIR:t}\" with title \"✅ 拼接完成\""
else
    # 失敗時告知
    error_msg=$(tail -n 3 wallpaper_run.log | tr -d '"' | tr '\n' ' ')
    osascript -e "display alert \"❌ 拼接失敗\" message \"原因可能是：$error_msg\" as critical"
fi

# 6. 清理臨時空間
cd /
rm -rf "$TEMP_WS"
