import subprocess
import re

def get_clipboard_urls():
    """從 macOS 剪貼簿獲取所有影片 URL"""
    try:
        content = subprocess.check_output(["pbpaste"], text=True).strip()
        # 匹配所有 https? URL
        urls = re.findall(r'https?://[a-zA-Z0-9\.\/_?=&%#:@+-]+', content)
        if urls:
            # 去重並保持順序
            seen = set()
            return [x for x in urls if not (x in seen or seen.add(x))]
    except Exception:
        pass
    return []
