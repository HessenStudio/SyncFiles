"""
X (Twitter) 下載器
處理 twitter.com 與 x.com 域名
反爬：X API 需要 auth token，使用 guest token 策略降低帳號風險
"""

import random
from downloaders.base import BaseDownloader
from utils.logger import log
from utils.cookie_manager import CookieManager


class TwitterDownloader(BaseDownloader):
    platform_name = "X (Twitter)"
    url_patterns = [
        r"(twitter\.com|x\.com)/(i/status|[^/]+/status)/\d+"
    ]

    def __init__(self):
        self._cookie_mgr = CookieManager("twitter")

    def _build_command(self, url: str, output_dir: str) -> list[str]:
        # 統一將 x.com 轉換為 twitter.com（yt-dlp extractor 相容性更好）
        url = url.replace("x.com/", "twitter.com/")

        cmd = self._base_ytdlp_args()
        cmd += ["-f", self._quality_format_selector()]

        # ── 反爬策略 ──────────────────────────────────────────────────────
        # X 平台使用 guest token 或 bearer token 進行 API 認證
        # 直接使用 yt-dlp 內建的 guest token 機制（無需帳號）
        cmd += ["--extractor-args", "twitter:api=syndication"]

        # User-Agent 偽裝
        cmd += ["--user-agent", _twitter_ua()]

        # 請求頭偽裝（模擬瀏覽器行為）
        cmd += [
            "--add-header", "Accept-Language:zh-TW,zh;q=0.9,en;q=0.8",
            "--add-header", "Accept:text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        ]

        # Cookie：X 平台建議使用一次性帳號的 cookie，不使用主力帳號
        # 僅在 guest token 失敗時啟用
        cookie_file = self._cookie_mgr.get_safe_cookie_file()
        if cookie_file:
            cmd += ["--cookies", cookie_file]

        # 增加延遲
        cmd += ["--sleep-requests", "2"]

        cmd += ["-o", self._output_template(output_dir)]
        cmd += [url]

        return cmd

    def _pre_download(self, url: str):
        log("info", "正在解析 X (Twitter) 影片…")
        log("debug", "使用 syndication API 模式（無需登入）")


def _twitter_ua() -> str:
    agents = [
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
    ]
    return random.choice(agents)
