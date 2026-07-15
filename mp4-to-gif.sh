#!/bin/bash

# 設定路徑
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

# 檢查必要工具
if ! command -v ffmpeg &> /dev/null; then
    osascript -e 'display notification "找不到 ffmpeg" with title "GIF 轉換失敗"'
    exit 1
fi

for input_file in "$@"; do
    if [[ -f "$input_file" ]]; then
        dir=$(dirname "$input_file")
        base=$(basename "$input_file")
        filename="${base%.*}"
        output_file="$dir/${filename}_mini.gif"

        # 使用 ffprobe 獲取資訊：寬度、高度
        info=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of default=noprint_wrappers=1 "$input_file")
        width=$(echo "$info" | grep '^width=' | cut -d= -f2)
        height=$(echo "$info" | grep '^height=' | cut -d= -f2)

        # --- 智慧解析度優化策略 (限制長邊 480) ---
        if [ "$width" -ge "$height" ]; then
            # 橫向或正方形：限制寬度最大 480
            if [ "$width" -gt 480 ]; then
                scale_filter="scale=480:-1"
            else
                scale_filter="scale=iw:-1"
            fi
        else
            # 豎向：限制高度最大 480
            if [ "$height" -gt 480 ]; then
                scale_filter="scale=-1:480"
            else
                scale_filter="scale=iw:-1"
            fi
        fi

        # --- 執行極致瘦身 GIF 轉換 (體積優先 + 節能模式) ---
        # -hwaccel videotoolbox: 使用硬體加速解碼影片
        # fps=5: 降至 5 幀，減少數據量
        # max_colors=128: 限制色彩總數，減小體積
        # stats_mode=diff: 只針對畫面差異部分優化，有利於壓縮
        # dither=bayer: 使用更利於壓縮的抖動算法

        taskpolicy -c background ffmpeg -hwaccel videotoolbox -i "$input_file" \
            -vf "fps=5,${scale_filter}:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=1" \
            -y "$output_file"
        
        if [ $? -eq 0 ]; then
            orig_size=$(du -h "$input_file" | cut -f1)
            new_size=$(du -h "$output_file" | cut -f1)
            osascript -e "display notification \"$orig_size -> $new_size (Max 480p/5fps)\" with title \"GIF 製作完成！\""
        else
            osascript -e "display notification \"處理 $base 失敗\" with title \"錯誤\""
        fi
    fi
done
