#!/bin/bash

# =================================================================
# 智能進化版 (Smart Evolution):
# 1. BPP 監控：自動識別高品質與低質源，防止畫質崩壞
# 2. 畫質底線：針對不同解析度鎖定最低碼率 (Bitrate Floor)
# 3. 智能縮放：僅縮小大圖，保護低解析度原始細節
# 4. 效益評估：若預期體積減少不足 10%，自動跳過以節省時間與品質
# 5. 健康診斷：損壞的時間戳或索引將強制修復
# =================================================================

export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

# 必要工具檢查
for cmd in ffmpeg ffprobe bc; do
    if ! command -v $cmd &> /dev/null; then
        osascript -e "display notification \"找不到 $cmd，請先安裝\" with title \"錯誤\""
        exit 1
    fi
done

LOG_FILE="/tmp/ffmpeg_compress.log"
echo "--- 智能任務啟動 $(date) ---" > "$LOG_FILE"

for input_file in "$@"; do
    [[ ! -f "$input_file" ]] && continue
    
    dir=$(dirname "$input_file")
    base=$(basename "$input_file")
    filename="${base%.*}"
    final_output="$dir/${filename}_smart_mini.mp4"

    echo "正在分析 $base..." >> "$LOG_FILE"

    # 1. 獲取原始細節
    metadata=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,bit_rate,r_frame_rate,codec_name -of default=noprint_wrappers=1 "$input_file")
    
    width=$(echo "$metadata" | grep '^width=' | cut -d= -f2)
    height=$(echo "$metadata" | grep '^height=' | cut -d= -f2)
    orig_br=$(echo "$metadata" | grep '^bit_rate=' | cut -d= -f2)
    fps_raw=$(echo "$metadata" | grep '^r_frame_rate=' | cut -d= -f2)
    codec=$(echo "$metadata" | grep '^codec_name=' | cut -d= -f2)
    
    # 若抓不到位元率，則嘗試從格式抓取
    if [[ -z "$orig_br" || "$orig_br" == "N/A" ]]; then
        orig_br=$(ffprobe -v error -show_entries format=bit_rate -of default=noprint_wrappers=1 "$input_file" | cut -d= -f2)
    fi

    # 2. 智能計算
    pixels=$((width * height))
    
    if [[ "$fps_raw" == *"/"* ]]; then
        fps=$(bc -l <<< "$fps_raw")
    else
        fps=$fps_raw
    fi

    if [[ -n "$orig_br" && "$orig_br" -gt 0 && -n "$pixels" && -n "$fps" && "$fps" != "0" ]]; then
        bpp=$(bc -l <<< "$orig_br / ($pixels * $fps)")
    else
        bpp=0
    fi

    # 2.5 健康診斷 (Health Check)
    duration=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$input_file")
    needs_repair=false
    if [[ -z "$duration" || "$duration" == "N/A" || "$orig_br" == "0" || -z "$orig_br" ]]; then
        needs_repair=true
        echo "⚠️ 檢測到檔案索引損壞或時間戳異常，將強制執行修復壓制。" >> "$LOG_FILE"
    fi

    # 3. 制定策略
    # A. 縮放策略
    if [ "$width" -gt 1280 ] || [ "$height" -gt 1280 ]; then
        scale_vf="scale='if(gt(iw,ih),min(iw,1280),-2)':'if(gt(iw,ih),-2,min(ih,1280))'"
    else
        scale_vf="null"
    fi

    # B. 碼率底線
    if [ "$pixels" -gt 2000000 ]; then floor=2000000;      # 1080p+
    elif [ "$pixels" -gt 900000 ]; then floor=1200000;    # 720p
    else floor=600000;                                     # 480p and below
    fi

    # C. 碼率與 BPP 策略
    if (( $(bc -l <<< "$bpp < 0.08") )); then
        ratio=0.85
        echo "檢測到低質源 (BPP: $bpp)，進入畫質保護模式" >> "$LOG_FILE"
    else
        ratio=0.65
    fi

    if [[ -n "$orig_br" && "$orig_br" -gt 0 ]]; then
        target_br=$(bc <<< "scale=0; $orig_br * $ratio / 1")
        [ "$target_br" -lt "$floor" ] && target_br=$floor
        max_br=$(bc <<< "scale=0; $target_br * 1.2 / 1")
    else
        target_br="1500000"
        max_br="2000000"
    fi

    # D. 效益評估
    if [[ -n "$orig_br" && "$orig_br" -gt 0 && "$needs_repair" == "false" ]]; then
        if [ "$target_br" -ge $((orig_br * 90 / 100)) ]; then
            echo "效益過低 (目標 $target_br >= 原始 $orig_br 的 90%)，且檔案健康，跳過處理。" >> "$LOG_FILE"
            continue
        fi
    fi

    # 修復模式強制調整
    if [[ "$needs_repair" == "true" ]]; then
        if [[ -n "$orig_br" && "$orig_br" -gt 0 ]]; then
            target_br=$((orig_br > floor ? orig_br : floor))
        else
            target_br=$floor
        fi
        max_br=$((target_br * 12 / 10))
    fi

    # 4. 智能幀率
    if [[ -n "$fps" && "$fps" != "0" ]]; then
        fps_val=$(bc <<< "scale=0; $fps / 1")
        [ "$fps_val" -gt 30 ] && fps_cmd="-r 30" || fps_cmd=""
    else
        fps_cmd=""
    fi

    # 5. 執行壓制
    ffmpeg -hide_banner -y \
        -hwaccel videotoolbox \
        -i "$input_file" \
        -c:v hevc_videotoolbox \
        -b:v "$target_br" \
        -maxrate "$max_br" \
        -bufsize "$((max_br * 2))" \
        -realtime 0 \
        -vf "$scale_vf" \
        $fps_cmd \
        -tag:v hvc1 \
        -c:a aac -b:a 64k -ac 2 \
        -map_metadata -1 -sn -dn \
        -movflags +faststart \
        "$final_output" >> "$LOG_FILE" 2>&1

    if [[ $? -eq 0 && -s "$final_output" ]]; then
        orig_size_h=$(du -h "$input_file" | awk '{print $1}')
        new_size_h=$(du -h "$final_output" | awk '{print $1}')
        echo "成功: $base ($orig_size_h -> $new_size_h)" >> "$LOG_FILE"
        
        BACKUP_DIR="$dir/original_files"
        mkdir -p "$BACKUP_DIR"
        mv "$input_file" "$BACKUP_DIR/"
        
        osascript -e "display notification \"$orig_size_h -> $new_size_h\" with title \"智能壓縮完成\""
    else
        echo "失敗: $base" >> "$LOG_FILE"
        [ ! -s "$final_output" ] && rm -f "$final_output"
        osascript -e "display notification \"請查看日誌\" with title \"壓縮失敗\""
    fi
done
