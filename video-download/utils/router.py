"""
平台路由器 - 自動識別 URL 對應的下載平台
新增平台只需：1) 建立 downloader 2) 在此 import 並加入 REGISTRY
"""

import re
from utils.logger import log

# ── 在此 import 所有平台下載器 ──────────────────────────────────────────────
from downloaders.youtube import YouTubeDownloader
from downloaders.twitter import TwitterDownloader
from downloaders.tiktok import TikTokDownloader
# from downloaders.instagram import InstagramDownloader  # 未來擴展範例
# from downloaders.bilibili import BilibiliDownloader

# ── 平台註冊表：按順序匹配，先聲明優先級更高 ───────────────────────────────
PLATFORM_REGISTRY = [
    YouTubeDownloader,
    TwitterDownloader,
    TikTokDownloader,
    # InstagramDownloader,
    # BilibiliDownloader,
]


class PlatformRouter:
    def __init__(self):
        self._registry = [cls() for cls in PLATFORM_REGISTRY]

    def resolve(self, url: str):
        """根據 URL 返回對應的下載器實例，找不到返回 None"""
        url = url.strip()
        for downloader in self._registry:
            if downloader.match(url):
                return downloader
        return None

    def list_platforms(self):
        """列出所有已註冊的平台"""
        log("info", f"目前支援 {len(self._registry)} 個平台：\n")
        for d in self._registry:
            patterns = "、".join(d.url_patterns)
            print(f"  📺  {d.platform_name}")
            print(f"       URL 格式：{patterns}\n")
