#!/bin/zsh
# ~/Apps-Dev/img_lossless.sh
# 終極 WebP 轉換方案：支援批量處理多種格式，自動替換原檔並保持感官無損畫質。

# 1. 環境設定
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

# 2. 依賴檢查
if ! command -v magick &> /dev/null; then
    osascript -e 'display notification "請先安裝 ImageMagick (brew install imagemagick)" with title "圖片壓縮工具"'
    exit 1
fi

# 3. 變數初始化
FILES=()
SUCCESS_COUNT=0
TOTAL_COUNT=0

# 4. 參數解析
for arg in "$@"; do
    [[ -f "$arg" ]] && FILES+=("$arg")
done

# 5. 核心處理函數
process_image() {
    local input="$1"
    local dir="${input:h}"
    local base="${input:t:r}"
    local ext="${input:e:l}"
    local output="${dir}/${base}.webp"

    # 如果已經是 webp，則進行優化，否則進行轉換
    if [[ "$ext" == "webp" ]]; then
        # 優化現有的 webp
        TEMP_FILE=$(mktemp).webp
        if magick "$input" -strip -quality 80 "$TEMP_FILE"; then
            mv -f "$TEMP_FILE" "$input"
            return 0
        fi
    else
        # 轉換為 webp (支援 jpg, png, heic, tiff, bmp 等)
        if magick "$input" -strip -quality 80 "$output"; then
            # 轉換成功後，如果輸出路徑不同於輸入（即格式改變了），刪除原檔
            [[ "$input" != "$output" ]] && rm -f "$input"
            return 0
        fi
    fi
    return 1
}

# 6. 主循環
for FILE_PATH in "${FILES[@]}"; do
    # 確保是絕對路徑
    [[ "$FILE_PATH" != /* ]] && FILE_PATH="$(pwd)/$FILE_PATH"
    
    # 過濾：只處理常見的靜態圖片格式
    EXT="${FILE_PATH:e:l}"
    if [[ ! "$EXT" =~ ^(png|jpg|jpeg|webp|tiff|bmp|heic|avif)$ ]]; then
        continue
    fi

    TOTAL_COUNT=$((TOTAL_COUNT + 1))

    if process_image "$FILE_PATH"; then
        SUCCESS_COUNT=$((SUCCESS_COUNT + 1))
    fi
done

# 7. 系統通知
if [[ $TOTAL_COUNT -gt 0 ]]; then
    MSG="成功處理 $SUCCESS_COUNT / $TOTAL_COUNT 張圖片，已轉換為高效 WebP 格式。"
    echo "$MSG"
    osascript -e "display notification \"$MSG\" with title \"圖片 WebP 壓縮\""
fi
