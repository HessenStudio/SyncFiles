#!/usr/bin/env python3
import http.server
import socketserver
import json
import os
import sys
from urllib.parse import urlparse

from utils.job_manager import JobManager
from utils.clipboard import get_clipboard_urls
from config.settings import OUTPUT_DIR

PORT = 8000
WEB_DIR = os.path.join(os.path.dirname(__file__), "web")


class VidgetHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=WEB_DIR, **kwargs)

    def _send_json(self, status: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> dict | None:
        content_length = int(self.headers.get("Content-Length", 0))
        if content_length <= 0:
            return None
        raw = self.rfile.read(content_length)
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            return None

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/jobs":
            jobs = JobManager.get_instance().list_jobs()
            self._send_json(200, {"jobs": jobs})
            return

        if path.startswith("/api/jobs/"):
            job_id = path[len("/api/jobs/"):]
            job = JobManager.get_instance().get_job(job_id)
            if not job:
                self._send_json(404, {"error": "任務不存在"})
                return
            self._send_json(200, job.to_dict())
            return

        if path == "/api/clipboard":
            urls = get_clipboard_urls()
            self._send_json(200, {"urls": urls, "url": urls[0] if urls else None})
            return

        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path != "/api/download":
            self.send_response(404)
            self.end_headers()
            return

        data = self._read_json_body()
        if data is None:
            self._send_json(400, {"error": "無效的 JSON"})
            return

        url = data.get("url", "").strip()
        job, error = JobManager.get_instance().create_job(url)
        if error:
            self._send_json(400, {"error": error})
            return

        self._send_json(202, {
            "job_id": job.id,
            "platform": job.platform,
            "status": job.status,
            "url": job.url,
        })


class ThreadingTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True


def run_server():
    if not os.path.exists(WEB_DIR):
        print(f"錯誤: 找不到 web 目錄 {WEB_DIR}")
        sys.exit(1)

    JobManager.get_instance()

    with ThreadingTCPServer(("", PORT), VidgetHandler) as httpd:
        print(f"Vidget 控制面板已啟動: http://localhost:{PORT}")
        print(f"下載目錄: {OUTPUT_DIR}")
        print("按 Ctrl+C 停止伺服器")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n正在停止伺服器...")
            httpd.server_close()


if __name__ == "__main__":
    run_server()
