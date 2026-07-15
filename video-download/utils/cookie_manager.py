"""
Cookie 管理器
核心設計原則：降低主帳號 Cookie 被濫用的風險
- 優先使用暫存 cookie 文件（手動匯出的訪客態 cookie）
- 不自動讀取已登入的瀏覽器 cookie（避免帳號關聯與風控）
- 提供 cookie 有效期管理，避免使用過期 cookie
"""

import os
import time
from pathlib import Path
from utils.logger import log
from config.settings import COOKIE_DIR, COOKIE_MAX_AGE_HOURS


class CookieManager:
    def __init__(self, platform: str):
        self.platform = platform
        self.cookie_dir = Path(COOKIE_DIR)
        self.cookie_dir.mkdir(parents=True, exist_ok=True)

    def get_safe_cookie_file(self) -> str | None:
        """
        返回安全的 cookie 文件路徑（訪客態 / 手動匯出的 cookie）
        如果文件不存在或已過期，返回 None
        """
        cookie_file = self.cookie_dir / f"{self.platform}_cookies.txt"

        if not cookie_file.exists():
            return None

        # 檢查 cookie 是否過期
        age_hours = (time.time() - cookie_file.stat().st_mtime) / 3600
        if age_hours > COOKIE_MAX_AGE_HOURS:
            log("warn", f"{self.platform} cookie 文件已超過 {COOKIE_MAX_AGE_HOURS} 小時，忽略使用")
            return None

        return str(cookie_file)

    def get_cookie_path(self) -> str:
        """返回 cookie 文件的完整路徑（用於手動匯出）"""
        return str(self.cookie_dir / f"{self.platform}_cookies.txt")

    def print_setup_guide(self):
        """打印 cookie 設置指南"""
        path = self.get_cookie_path()
        print(f"""
📋 {self.platform} Cookie 設置指南
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️  安全建議：使用一次性帳號或訪客態 cookie，勿使用主力帳號

方法 1（推薦）：使用瀏覽器擴展匯出 cookie
  1. 安裝 "Get cookies.txt LOCALLY" 或 "EditThisCookie" 擴展
  2. 在無痕模式中訪問 {self.platform}（不需登入）
  3. 匯出 cookie 為 Netscape 格式
  4. 儲存至：{path}

方法 2：使用 yt-dlp 匯出
  yt-dlp --cookies-from-browser safari \\
    --cookies {path} \\
    --skip-download "https://www.youtube.com"

  ⚠️  建議使用未登入的 Safari（訪客 cookie 不含帳號 token）

Cookie 有效期：{COOKIE_MAX_AGE_HOURS} 小時（到期後自動失效）
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
""")
