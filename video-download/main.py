#!/usr/bin/env python3
"""
vidget - 多平台影片下載工具
支援 YouTube、X (Twitter)、TikTok，可輕鬆擴展新平台
"""

import sys
import argparse
import subprocess
from utils.clipboard import get_clipboard_urls
from utils.router import PlatformRouter
from utils.logger import setup_logger, log, notify
from config.settings import OUTPUT_DIR

def parse_args():
    parser = argparse.ArgumentParser(
        prog="vidget",
        description="多平台影片下載工具（YouTube / X / TikTok）",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
範例:
  python main.py                          # 自動讀取剪貼簿 URL
  python main.py -u "https://youtube.com/watch?v=xxx"
  python main.py -u "https://x.com/user/status/xxx"
  python main.py -u "https://tiktok.com/@user/video/xxx"
  python main.py --list-platforms         # 列出支援的平台
        """
    )
    parser.add_argument(
        "-u", "--url",
        type=str,
        default=None,
        help="影片 URL（不填則自動讀取剪貼簿）"
    )
    parser.add_argument(
        "-o", "--output",
        type=str,
        default=None,
        help=f"下載目錄（預設：{OUTPUT_DIR}）"
    )
    parser.add_argument(
        "--list-platforms",
        action="store_true",
        help="列出所有支援的平台"
    )
    parser.add_argument(
        "--no-clipboard",
        action="store_true",
        help="禁止自動讀取剪貼簿"
    )
    parser.add_argument(
        "-v", "--verbose",
        action="store_true",
        help="顯示詳細日誌"
    )
    return parser.parse_args()


def check_dependencies():
    """檢查必要工具是否已安裝"""
    missing = []
    for tool in ["yt-dlp", "ffmpeg"]:
        try:
            subprocess.run([tool, "--version"], capture_output=True, check=True)
        except (subprocess.CalledProcessError, FileNotFoundError):
            missing.append(tool)
    if missing:
        log("error", f"缺少必要工具：{', '.join(missing)}")
        log("info", "安裝方式：brew install yt-dlp ffmpeg")
        sys.exit(1)


def main():
    args = parse_args()
    setup_logger(verbose=args.verbose)

    router = PlatformRouter()

    if args.list_platforms:
        router.list_platforms()
        return

    check_dependencies()

    # 取得 URL 列表
    urls = args.url
    if not urls:
        if args.no_clipboard:
            log("error", "未提供 URL，且已禁止讀取剪貼簿")
            sys.exit(1)
        urls = get_clipboard_urls()
        if not urls:
            log("error", "剪貼簿中未找到有效的影片 URL")
            log("info", "請複製影片連結後重試，或使用 -u 手動輸入 URL")
            sys.exit(1)
        log("info", f"✓ 從剪貼簿讀取 {len(urls)} 個 URL")

    output_dir = args.output or OUTPUT_DIR
    
    success_count = 0
    total = len(urls)

    for i, url in enumerate(urls, 1):
        log("info", f"[{i}/{total}] 正在處理：{url}")
        
        # 路由到對應的平台下載器
        downloader = router.resolve(url)
        if not downloader:
            log("error", f"不支援的平台或無效 URL：{url}")
            continue

        log("info", f"✓ 識別平台：{downloader.platform_name}")
        if downloader.download(url, output_dir):
            success_count += 1
            
    if total > 1:
        summary = f"任務完成：成功 {success_count} / 總計 {total}"
        log("success" if success_count == total else "warn", summary)
        notify(summary, "批次下載結果")
        
    sys.exit(0 if success_count > 0 else 1)


if __name__ == "__main__":
    main()
