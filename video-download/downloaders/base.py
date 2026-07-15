"""
下載器基類 - 所有平台下載器必須繼承此類
實現統一介面，確保路由器可以無差別調用
"""

import re
import subprocess
import os
from abc import ABC, abstractmethod
from typing import Optional
from utils.logger import log
from config.settings import QUALITY_FORMATS, DEFAULT_FORMAT_FALLBACK, FFMPEG_PATH, YTDLP_PATH


class BaseDownloader(ABC):
    """
    平台下載器基類。
    子類必須實現：
      - platform_name (str)
      - url_patterns  (list[str]) - 用於 match() 的正則列表
      - _build_command() - 返回最終的 yt-dlp 命令
    子類可選覆蓋：
      - _pre_download()  - 下載前鉤子（如 cookie 驗證）
      - _post_download() - 下載後鉤子（如清理臨時文件）
    """

    platform_name: str = "Unknown"
    url_patterns: list[str] = []
    _last_error: str | None = None

    def match(self, url: str) -> bool:
        """判斷 URL 是否屬於本平台"""
        return any(re.search(pattern, url, re.IGNORECASE) for pattern in self.url_patterns)

    def download(self, url: str, output_dir: str) -> bool:
        """
        主下載流程（模板方法模式）
        返回 True 表示成功，False 表示失敗
        """
        os.makedirs(output_dir, exist_ok=True)
        self._last_error = None

        self._pre_download(url)

        cmd = self._build_command(url, output_dir)
        log("debug", f"執行命令：{' '.join(cmd)}")

        success, last_error = self._run(cmd)

        if success:
            self._post_download(url, output_dir)
            log("success", f"✓ 下載完成 → {output_dir}")
        else:
            msg = last_error or "下載失敗，請檢查 URL 或網路連線"
            log("error", msg)
            self._last_error = msg

        return success

    @abstractmethod
    def _build_command(self, url: str, output_dir: str) -> list[str]:
        """子類實現：返回完整的 yt-dlp 命令列表"""
        ...

    def _pre_download(self, url: str):
        """下載前鉤子（子類可選覆蓋）"""
        pass

    def _post_download(self, url: str, output_dir: str):
        """下載後鉤子（子類可選覆蓋）"""
        pass

    def _run(self, cmd: list[str]) -> tuple[bool, str | None]:
        """執行命令並串流輸出，同時解析進度"""
        # 下載進度正則：[download]  10.0% of 100.00MiB at 10.00MiB/s ETA 00:09
        progress_re = re.compile(r"\[download\]\s+([\d.]+)%\s+of\s+\S+\s+at\s+(\S+)\s+ETA\s+(\S+)")
        last_error: str | None = None

        try:
            process = subprocess.Popen(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1
            )
            for line in process.stdout:
                line = line.rstrip()
                if not line:
                    continue

                if "ERROR:" in line:
                    last_error = line.split("ERROR:", 1)[-1].strip()
                elif "YoutubeDLError:" in line:
                    last_error = line.split("YoutubeDLError:", 1)[-1].strip()

                match = progress_re.search(line)
                if match:
                    percent = float(match.group(1))
                    speed = match.group(2)
                    eta = match.group(3)
                    log("progress", {"percent": percent, "speed": speed, "eta": eta})
                else:
                    log("raw", line)

            process.wait()
            return process.returncode == 0, last_error
        except Exception as e:
            log("error", f"執行錯誤：{e}")
            return False, str(e)

    def _base_ytdlp_args(self) -> list[str]:
        """
        通用 yt-dlp 基礎參數（所有平台共用）
        子類在 _build_command() 中可追加平台特定參數
        """
        args = [
            YTDLP_PATH,
            "--no-playlist",
            "--merge-output-format", "mp4",
            "--embed-thumbnail",
            "--add-metadata",
            "--no-mtime",
            "--socket-timeout", "30",
            "--retries", "3",
            "--fragment-retries", "3",
        ]
        if FFMPEG_PATH:
            args += ["--ffmpeg-location", FFMPEG_PATH]
        return args

    def _quality_format_selector(self) -> str:
        """
        畫質選擇器：優先 1080p，最低 720p，回退到最佳可用
        """
        return QUALITY_FORMATS

    def _output_template(self, output_dir: str) -> str:
        """統一的輸出路徑模板"""
        return os.path.join(output_dir, "%(uploader)s - %(title)s [%(id)s].%(ext)s")
