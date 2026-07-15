"""
后台下载任务队列管理
HTTP 请求短连接提交任务，worker 线程异步执行下载
"""

import queue
import threading
import time
import uuid
from dataclasses import dataclass, field
from typing import Any

from config.settings import OUTPUT_DIR
from utils.logger import set_log_callback, log
from utils.router import PlatformRouter

MAX_LOGS = 500


@dataclass
class Job:
    id: str
    url: str
    platform: str | None = None
    status: str = "queued"  # queued | running | completed | failed
    progress: dict[str, Any] = field(default_factory=lambda: {"percent": 0, "speed": "--", "eta": "--:--"})
    logs: list[dict[str, str]] = field(default_factory=list)
    error: str | None = None
    created_at: float = field(default_factory=time.time)
    finished_at: float | None = None
    _lock: threading.Lock = field(default_factory=threading.Lock, repr=False)

    def append_log(self, level: str, message: Any):
        with self._lock:
            if level == "progress" and isinstance(message, dict):
                self.progress = {
                    "percent": message.get("percent", 0),
                    "speed": message.get("speed", "--"),
                    "eta": message.get("eta", "--:--"),
                }
                return

            entry = {"level": level, "message": str(message)}
            self.logs.append(entry)
            if len(self.logs) > MAX_LOGS:
                self.logs = self.logs[-MAX_LOGS:]

    def to_dict(self) -> dict:
        with self._lock:
            return {
                "id": self.id,
                "url": self.url,
                "platform": self.platform,
                "status": self.status,
                "progress": dict(self.progress),
                "logs": list(self.logs),
                "error": self.error,
                "created_at": self.created_at,
                "finished_at": self.finished_at,
            }


class JobManager:
    _instance: "JobManager | None" = None
    _lock = threading.Lock()

    def __init__(self):
        self._jobs: dict[str, Job] = {}
        self._jobs_lock = threading.Lock()
        self._queue: queue.Queue[str] = queue.Queue()
        self._router = PlatformRouter()
        self._worker = threading.Thread(target=self._worker_loop, daemon=True, name="vidget-worker")
        self._worker.start()

    @classmethod
    def get_instance(cls) -> "JobManager":
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = cls()
        return cls._instance

    def create_job(self, url: str) -> tuple[Job | None, str | None]:
        url = url.strip()
        if not url:
            return None, "缺少 URL"

        downloader = self._router.resolve(url)
        if not downloader:
            return None, f"不支援的平台或無效 URL：{url}"

        job = Job(
            id=uuid.uuid4().hex[:12],
            url=url,
            platform=downloader.platform_name,
        )
        with self._jobs_lock:
            self._jobs[job.id] = job

        self._queue.put(job.id)
        return job, None

    def get_job(self, job_id: str) -> Job | None:
        with self._jobs_lock:
            return self._jobs.get(job_id)

    def list_jobs(self, limit: int = 20) -> list[dict]:
        with self._jobs_lock:
            jobs = sorted(self._jobs.values(), key=lambda j: j.created_at, reverse=True)
            return [j.to_dict() for j in jobs[:limit]]

    def _worker_loop(self):
        while True:
            job_id = self._queue.get()
            try:
                self._run_job(job_id)
            except Exception as e:
                job = self.get_job(job_id)
                if job:
                    job.status = "failed"
                    job.error = str(e)
                    job.finished_at = time.time()
                    job.append_log("error", f"內部錯誤：{e}")
            finally:
                self._queue.task_done()

    def _run_job(self, job_id: str):
        job = self.get_job(job_id)
        if not job:
            return

        job.status = "running"
        job.append_log("info", f"發起任務: {job.url}")

        downloader = self._router.resolve(job.url)
        if not downloader:
            job.status = "failed"
            job.error = f"不支援的平台或無效 URL：{job.url}"
            job.finished_at = time.time()
            job.append_log("error", job.error)
            return

        job.append_log("info", f"✓ 識別平台：{downloader.platform_name}")
        set_log_callback(job.append_log)

        try:
            success = downloader.download(job.url, OUTPUT_DIR)
            if success:
                job.status = "completed"
            else:
                job.status = "failed"
                job.error = getattr(downloader, "_last_error", None) or "下載失敗，請檢查 URL 或網路連線"
        except Exception as e:
            job.status = "failed"
            job.error = str(e)
            job.append_log("error", f"執行錯誤：{e}")
        finally:
            set_log_callback(None)
            job.finished_at = time.time()
