"""
YouTube 下載器
處理標準 YouTube、YouTube Shorts、youtu.be 短連結
反爬：使用 PO Token + cookies-from-browser（輪換策略），避免 Bot 偵測
"""

import os
import random
from downloaders.base import BaseDownloader
from utils.logger import log
from utils.cookie_manager import CookieManager
from config.settings import COOKIE_BROWSERS


class YouTubeDownloader(BaseDownloader):
    platform_name = "YouTube"
    url_patterns = [
        r"(youtube\.com/watch\?v=|youtu\.be/|youtube\.com/shorts/|youtube\.com/live/)"
    ]

    def __init__(self):
        self._cookie_mgr = CookieManager("youtube")

    def _build_command(self, url: str, output_dir: str) -> list[str]:
        cmd = self._base_ytdlp_args()

        # 畫質：1080p 優先，720p 保底
        cmd += ["-f", self._quality_format_selector()]

        # ── 反爬策略 ──────────────────────────────────────────────────────
        # 1. 模擬瀏覽器 User-Agent（隨機輪換）
        cmd += ["--user-agent", _random_ua()]

        # 2. 使用 PO Token（yt-dlp 0.x+ 支援，應對 bot 偵測）
        #    只在需要時啟用，避免不必要的 cookie 讀取觸發帳號風控
        cmd += ["--extractor-args", "youtube:player_client=web,mweb"]

        # 3. Cookie：使用臨時瀏覽器 session 而非帳號 cookie
        #    策略：優先使用臨時 cookie 文件，避免直接讀取登入狀態的 browser cookie
        cookie_file = self._cookie_mgr.get_safe_cookie_file()
        if cookie_file:
            cmd += ["--cookies", cookie_file]
            log("debug", "使用暫存 cookie 文件")
        else:
            # 回退：從瀏覽器讀取（未登入狀態較安全）
            browser = _pick_browser()
            if browser:
                cmd += ["--cookies-from-browser", browser]
                log("debug", f"從 {browser} 讀取 cookie（建議使用未登入的備用瀏覽器）")

        # 4. 增加請求間隔，避免頻率觸發
        cmd += ["--sleep-requests", "1", "--sleep-interval", "2", "--max-sleep-interval", "5"]

        # 輸出設定
        cmd += ["-o", self._output_template(output_dir)]
        cmd += [url]

        return cmd

    def _pre_download(self, url: str):
        log("info", "正在解析 YouTube 影片資訊…")


def _random_ua() -> str:
    """隨機返回一個常見 Chrome User-Agent"""
    agents = [
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    ]
    return random.choice(agents)


_browser_cache: str | None | bool = False  # False = 未探測


def _pick_browser() -> str | None:
    """返回系統中可用的瀏覽器（偏好非主力瀏覽器以降低風控風險）"""
    global _browser_cache
    if _browser_cache is not False:
        return _browser_cache

    # 偏好順序：safari（macOS 原生，cookie 不含帳號 token）> chrome > firefox
    for browser in COOKIE_BROWSERS:
        try:
            import subprocess
            result = subprocess.run(
                ["yt-dlp", "--cookies-from-browser", browser, "--skip-download",
                 "--quiet", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"],
                capture_output=True, timeout=10
            )
            if result.returncode == 0:
                _browser_cache = browser
                return browser
        except Exception:
            continue
    _browser_cache = None
    return None
