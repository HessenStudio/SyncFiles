#!/bin/bash

# ==========================================
# 影片下載總路由 (Video DL Router)
# ==========================================

export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
ENGINES_DIR="/Users/tesla/Apps-Dev/video-dl/engines"
MOVIE_DIR="/Users/tesla/Movies"

notify() {
    local clean_msg=$(echo "$1" | tr -cd '[:alnum:],. ' | cut -c 1-80)
    osascript -e "display notification \"$clean_msg\" with title \"$2\""
}

# --- 1. 獲取原始輸入 ---
RAW_INPUT="$*"
if [[ -z "$RAW_INPUT" ]] && [[ ! -t 0 ]]; then
    RAW_INPUT=$(cat)
fi

if [[ -z "$RAW_INPUT" ]]; then
    notify "未偵測到網址" "輸入為空"
    exit 0
fi

# --- 2. 核彈級焊接修復 ---
# 徹底解決換行與空格導致的網址截斷
URL_LIST=$(echo "$RAW_INPUT" | tr -d '\n\r' | sed 's/http/\nhttp/g' | grep -Eo 'https?://[a-zA-Z0-9\.\/_?=&%#:@+-]+')

if [[ -z "$URL_LIST" ]]; then
    notify "內容不包含有效影片網址" "校驗失敗"
    exit 0
fi

# --- 3. 路由分發與實體監控 ---
echo "$URL_LIST" | while read -r url; do
    [[ -z "$url" || ${#url} -lt 12 ]] && continue
    
    # 清除網址內的殘留空格
    url=$(echo "$url" | tr -d '[:space:]')
    domain=$(echo "$url" | sed -E 's/https?:\/\/(www\.)?//' | cut -d'/' -f1)
    
    # 紀錄下載前目錄狀態
    LAST_BEFORE=$(ls -t "$MOVIE_DIR" | head -n 1)
    
    PLATFORM="通用"
    ENGINE="$ENGINES_DIR/youtube.sh" # 預設使用通用引擎
    
    if [[ "$domain" =~ twitter\.com|x\.com ]]; then
        PLATFORM="Twitter (X)"; ENGINE="$ENGINES_DIR/x_twitter.sh"
    elif [[ "$domain" =~ tiktok\.com|douyin\.com ]]; then
        PLATFORM="TikTok / 抖音"; ENGINE="$ENGINES_DIR/tiktok.sh"
    elif [[ "$domain" =~ youtube\.com|youtu\.be ]]; then
        PLATFORM="YouTube"; ENGINE="$ENGINES_DIR/youtube.sh"
    fi

    notify "正在啟動 $PLATFORM 下載引擎..." "任務處理中"
    
    # 執行物理隔離的引擎
    "$ENGINE" "$url" >/dev/null 2>&1
    
    # 物理落地檢查
    LAST_AFTER=$(ls -t "$MOVIE_DIR" | head -n 1)
    
    if [[ "$LAST_AFTER" != "$LAST_BEFORE" && -n "$LAST_AFTER" ]]; then
        notify "下載成功：$LAST_AFTER" "$PLATFORM"
    else
        notify "下載失敗，請查看 ~/Movies/logs" "$PLATFORM"
    fi
done
