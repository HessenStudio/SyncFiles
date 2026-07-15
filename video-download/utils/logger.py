import sys
import subprocess
import threading

# 使用 thread-local 存儲回調函數，避免多執行緒衝突
_local_data = threading.local()

def setup_logger(verbose=False):
    global _verbose
    _verbose = verbose

def notify(message, title="Vidget"):
    """發送 macOS 系統通知"""
    try:
        clean_msg = message.replace('"', '\\"')
        subprocess.run(["osascript", "-e", f'display notification "{clean_msg}" with title "{title}"'], check=False)
    except Exception:
        pass

def set_log_callback(callback):
    _local_data.callback = callback

def log(level, message):
    levels = {
        "info": "\033[94m[INFO]\033[0m",
        "success": "\033[92m[SUCCESS]\033[0m",
        "error": "\033[91m[ERROR]\033[0m",
        "warn": "\033[93m[WARN]\033[0m",
        "debug": "\033[90m[DEBUG]\033[0m",
        "raw": ""
    }
    
    if level == "debug" and not globals().get("_verbose", False):
        return
        
    prefix = levels.get(level, f"[{level.upper()}]")
    
    # 終端機輸出
    if level == "raw":
        print(message)
    else:
        print(f"{prefix} {message}")
        
    # 回呼函數輸出 (用於 Web UI)
    callback = getattr(_local_data, 'callback', None)
    if callback:
        callback(level, message)
        
    # 重要訊息發送系統通知
    if level == "success":
        notify(message, "下載成功")
    elif level == "error":
        notify(message, "下載失敗")
