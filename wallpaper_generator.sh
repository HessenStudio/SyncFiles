#!/bin/zsh
# ==============================================================================
# 腳本名稱：wallpaper_generator.sh (Grid-Bento 自立版)
# 使用場景：macOS 快捷指令 (Shortcuts) - Finder 右鍵「快速動作」入口
# 核心功能：將多張圖片自動合成一張 16:9 比例的「Bento 網格風格」拼接壁紙
# ==============================================================================
# [技術實現]
# 1. 幾何優化：使用 Python 腳本進行網格佔位計算。
# 2. 佈局算法：基於 16x9 粗粒度網格，自動匹配圖片長寬比與網格跨度 (Span)。
# 3. 圖像渲染：調用 ImageMagick (magick) 執行高效的縮放、裁剪與圖層壓平。
# 4. 安全隔離：在 /tmp 建立臨時工作空間，使用符號連結 (Symlink) 處理原始圖片以節省空間。
#
# [主要參數]
# - 分辨率：2560x1440 (16:9, 適配 2K 顯示器)
# - 網格規格：16x9 (單元格大小約 160x160px)
# - 輸出路徑：與第一張輸入圖片同目錄（若不可寫則輸出至桌面）
# ==============================================================================

# 1. 環境初始化
# 嘗試從常見路徑尋找依賴
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"

# 檢查核心依賴
if ! command -v magick &> /dev/null; then
    osascript -e 'display notification "請安裝 ImageMagick (brew install imagemagick)" with title "⚠️ 環境缺失"'
    exit 1
fi

# 2. 參數檢查
if [[ $# -eq 0 ]]; then
    exit 0
fi

# 獲取第一張圖片的目錄作為輸出目標
OUTPUT_DIR="$(dirname "$1")"
# 如果目錄不可寫（如在某些系統保護資料夾），則輸出到桌面
[[ ! -w "$OUTPUT_DIR" ]] && OUTPUT_DIR="$HOME/Desktop"

# 3. 建立臨時工作空間
TEMP_WS=$(mktemp -d -t wallpaper_ws_XXXXXXXX)
cd "$TEMP_WS" || exit 1

# 將選中的文件連結到臨時目錄
i=1
files=()
for f in "$@"; do
    if [[ -f "$f" ]]; then
        ext="${f:e:l}"
        [[ -z "$ext" ]] && ext="png"
        target_name="img_${i}.${ext}"
        ln -s "$f" "$target_name"
        files+=("$target_name")
        ((i++))
    fi
done

# 4. 執行拼接邏輯 (Grid-Bento 核心算法)
{
    local max_w=2560
    local target_h=1440
    local output_path="wallpaper_result.png"

    echo "🎨 正在啟動 Grid-Bento 自適應佈局算法 (優化目標: 2560x1440 16:9) ..."
    
    # 預提取所有圖片的比例信息
    local img_info_file="img_info.txt"
    magick identify -format "%w %h %i\n" "${files[@]}" > "$img_info_file"
    
    echo "🧮 正在進行網格幾何優化..."
    
    local magick_cmd=$(python3 <<EOF
import sys, random, math

# 解析圖片數據
images = []
try:
    with open("$img_info_file", "r") as f:
        for line in f:
            parts = line.strip().split(' ', 2)
            if len(parts) == 3:
                w, h = int(parts[0]), int(parts[1])
                images.append({'w': w, 'h': h, 'path': parts[2], 'ratio': w/h})
except Exception as e:
    print(f"Error reading info: {e}", file=sys.stderr)
    sys.exit(1)

if not images:
    print("No images found", file=sys.stderr)
    sys.exit(1)

# 網格定義 (16x9 粗粒度網格，確保單個區塊更大)
cols, rows = 16, 9
grid = [[False for _ in range(cols)] for _ in range(rows)]

def find_first_empty():
    for r in range(rows):
        for c in range(cols):
            if not grid[r][c]: return r, c
    return None, None

def can_place(r, c, w, h):
    if r + h > rows or c + w > cols: return False
    for i in range(r, r + h):
        for j in range(c, c + w):
            if grid[i][j]: return False
    return True

def place(r, c, w, h):
    for i in range(r, r + h):
        for j in range(c, c + w):
            grid[i][j] = True

placed_rects = []
img_pool = images[:]
random.shuffle(img_pool)
pool_idx = 0

while True:
    r, c = find_first_empty()
    if r is None: break
    
    img = img_pool[pool_idx % len(images)]
    pool_idx += 1
    
    best_span = (1, 1)
    min_diff = 999
    
    # 定義可能的跨度組合 (寬, 高)
    possible_spans = [(2,2), (3,3), (4,4), (4,3), (3,4), (2,3), (3,2), (5,3), (3,5), (6,4), (4,6), (2,1), (1,2)]
    random.shuffle(possible_spans)
    
    for sw, sh in possible_spans:
        if can_place(r, c, sw, sh):
            span_ratio = sw / sh
            diff = abs(span_ratio - img['ratio'])
            if diff < min_diff:
                min_diff = diff
                best_span = (sw, sh)
    
    sw, sh = best_span
    if not can_place(r, c, sw, sh):
        sw, sh = 1, 1
        
    place(r, c, sw, sh)
    placed_rects.append({'r': r, 'c': c, 'sw': sw, 'sh': sh, 'path': img['path']})

# 轉換為像素座標
cell_w = $max_w / cols
cell_h = $target_h / rows

cmd_parts = ["magick -size {}x{} canvas:black".format($max_w, $target_h)]
for rect in placed_rects:
    px_x = int(rect['c'] * cell_w)
    px_y = int(rect['r'] * cell_h)
    px_w = int(rect['sw'] * cell_w)
    px_h = int(rect['sh'] * cell_h)
    
    ov = 1
    cmd_parts.append(r"\( '{}' -resize {}x{}^ -gravity center -extent {}x{} -repage +{}+{} \)".format(
        rect['path'], px_w+ov, px_h+ov, px_w+ov, px_h+ov, px_x, px_y
    ))

cmd_parts.append("-layers flatten")
print(" ".join(cmd_parts))
EOF
)

    if [[ -n "$magick_cmd" ]]; then
        eval "${magick_cmd} -limit thread 1 \"$output_path\""
    else
        echo "❌ Python 計算失敗"
        exit 1
    fi
} > wallpaper_run.log 2>&1

# 5. 移交結果並清理
if [[ -f "wallpaper_result.png" ]]; then
    final_name="Wallpaper_Bento_$(date +%Y%m%d_%H%M%S).png"
    mv "wallpaper_result.png" "$OUTPUT_DIR/$final_name"
    
    # 成功通知
    osascript -e "display notification \"壁紙已儲存至：${OUTPUT_DIR:t}\" with title \"✅ 拼貼完成\""
else
    # 失敗時告知
    error_msg=$(tail -n 3 wallpaper_run.log | tr -d '"' | tr '\n' ' ')
    osascript -e "display alert \"❌ 拼接失敗\" message \"原因可能是：$error_msg \n請檢查圖片格式或系統資源。\" as critical"
fi

# 6. 徹底清理臨時空間
cd /
rm -rf "$TEMP_WS"
