"""
全域設定
修改此文件來調整下載行為
"""

import os
import shutil
from pathlib import Path

# ── 下載目錄 ──────────────────────────────────────────────────────────────
OUTPUT_DIR = os.path.expanduser("~/Movies")

# ── 工具路徑（yt-dlp 需要絕對路徑才能找到 ffmpeg）──────────────────────────
FFMPEG_PATH = shutil.which("ffmpeg")
YTDLP_PATH = shutil.which("yt-dlp") or "yt-dlp"

# ── Cookie 設定 ───────────────────────────────────────────────────────────
# Cookie 文件儲存目錄
COOKIE_DIR = os.path.expanduser("~/.config/vidget/cookies")

# Cookie 有效期（小時），超過此時間的 cookie 文件將被忽略
# 建議：YouTube 設為 48h，X/TikTok 設為 24h
COOKIE_MAX_AGE_HOURS = 48

# 瀏覽器偏好順序（用於 --cookies-from-browser 回退）
# ⚠️ 安全提示：排在前面的瀏覽器優先被讀取
# 建議將「未登入的備用瀏覽器」排在最前面
COOKIE_BROWSERS = [
    "safari",   # macOS 原生，通常含訪客態 cookie
    "firefox",
    "chrome",
    "chromium",
]

# ── 畫質設定 ──────────────────────────────────────────────────────────────
# 格式選擇器說明：
# 1. 優先 1080p (height=1080) 的最佳視頻 + 最佳音頻
# 2. 退而求其次 720p
# 3. 再退至任何高於 720p 的版本
# 4. 最後回退到 yt-dlp 預設最佳格式
QUALITY_FORMATS = (
    "bestvideo[height=1080][ext=mp4]+bestaudio[ext=m4a]/"
    "bestvideo[height=1080]+bestaudio/"
    "bestvideo[height=720][ext=mp4]+bestaudio[ext=m4a]/"
    "bestvideo[height=720]+bestaudio/"
    "bestvideo[height>=720]+bestaudio/"
    "best[height>=720]/"
    "bestvideo+bestaudio/"
    "best"
)

# 畫質選擇失敗時的最終回退
DEFAULT_FORMAT_FALLBACK = "best"
