"""yt-dlp 运行环境检测与路径解析"""

import shutil
import subprocess

_impersonate_cache: bool | None = None


def resolve_binary(name: str) -> str | None:
    return shutil.which(name)


def impersonate_available(target: str = "chrome") -> bool:
    """检测 yt-dlp 是否支持指定 impersonate 目标"""
    global _impersonate_cache
    if _impersonate_cache is not None:
        return _impersonate_cache

    ytdlp = resolve_binary("yt-dlp")
    if not ytdlp:
        _impersonate_cache = False
        return False

    try:
        result = subprocess.run(
            [ytdlp, "--impersonate", target, "--skip-download", "--quiet",
             "https://www.youtube.com/watch?v=jNQXAC9IVRw"],
            capture_output=True,
            text=True,
            timeout=15,
        )
        _impersonate_cache = result.returncode == 0
    except Exception:
        _impersonate_cache = False

    return _impersonate_cache
