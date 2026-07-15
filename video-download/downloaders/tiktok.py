"""
TikTok 下載器
處理 tiktok.com 短片與 vm.tiktok.com 短連結
反爬：TikTok 使用設備指紋 + 簽名機制，需要特殊處理
"""

import random
from downloaders.base import BaseDownloader
from utils.logger import log
from utils.cookie_manager import CookieManager
from utils.ytdlp_helpers import impersonate_available


class TikTokDownloader(BaseDownloader):
    platform_name = "TikTok"
    url_patterns = [
        r"(tiktok\.com/@[^/]+/video/\d+|vm\.tiktok\.com/[A-Za-z0-9]+|vt\.tiktok\.com/[A-Za-z0-9]+)"
    ]

    def __init__(self):
        self._cookie_mgr = CookieManager("tiktok")

    def _build_command(self, url: str, output_dir: str) -> list[str]:
        cmd = self._base_ytdlp_args()

        # TikTok 的影片通常只有單一清晰度，但仍套用格式選擇器
        cmd += ["-f", "bestvideo[height>=720]+bestaudio/best[height>=720]/bestvideo+bestaudio/best"]

        # ── 反爬策略 ──────────────────────────────────────────────────────
        # TikTok 依賴設備指紋驗證，使用移動端 UA 效果更好
        cmd += ["--user-agent", _tiktok_mobile_ua()]

        # impersonate 需 curl_cffi，不可用時跳過並提示用戶提供 cookie
        if impersonate_available():
            cmd += ["--impersonate", "chrome"]
        else:
            log("warn", "TikTok 反爬需要 curl_cffi（目前不可用）。"
                "請為 yt-dlp 安裝：/opt/homebrew/opt/yt-dlp/libexec/bin/python -m pip install curl_cffi；"
                "或匯出訪客 cookie 至 ~/.config/vidget/cookies/tiktok_cookies.txt")

        # 請求頭偽裝
        cmd += [
            "--add-header", "Accept-Language:zh-TW,zh;q=0.9",
            "--add-header", "Referer:https://www.tiktok.com/",
        ]

        # Cookie 處理：TikTok 強依賴 cookie，但使用主帳號 cookie 有風險
        # 建議使用未登入狀態的瀏覽器 cookie（訪客態）
        cookie_file = self._cookie_mgr.get_safe_cookie_file()
        if cookie_file:
            cmd += ["--cookies", cookie_file]
            log("debug", "使用暫存 TikTok cookie")
        else:
            log("debug", "以訪客身份嘗試下載（如失敗請提供 cookie）")

        # 增加隨機延遲，避免頻率限制
        cmd += [
            "--sleep-requests", str(random.randint(2, 4)),
            "--sleep-interval", "3",
            "--max-sleep-interval", "8",
        ]

        cmd += ["-o", self._output_template(output_dir)]
        cmd += [url]

        return cmd

    def _pre_download(self, url: str):
        log("info", "正在解析 TikTok 影片…")
        log("debug", "嘗試獲取無水印版本")


def _tiktok_mobile_ua() -> str:
    """TikTok 對移動端 UA 的相容性更好"""
    agents = [
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
    ]
    return random.choice(agents)
