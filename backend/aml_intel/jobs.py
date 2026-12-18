"""Background jobs with per-source progress, elapsed time and cancellation (keeps the UI responsive)."""
import threading
import contextvars
import time
import traceback
import uuid
from concurrent.futures import ThreadPoolExecutor
from .storage.db import CURRENT_ACTOR


class Job:
    def __init__(self, kind, case_id=None, label=''):
        self.id = uuid.uuid4().hex[:12]
        self.kind, self.case_id, self.label = kind, case_id, label
        self.owner = CURRENT_ACTOR.get()
        self.status = 'queued'
        self.progress = 0
        self.message = ''
        self.sources = {}
        self.result = None
        self.error = None
        self.cancel = threading.Event()
        self.started = time.time()
        self.finished = None

    def update(self, message=None, progress=None):
        if message is not None:
            self.message = message
        if progress is not None:
            self.progress = max(0, min(100, int(progress)))

    def source(self, name, status, detail=None, **extra):
        s = self.sources.setdefault(name, dict(name=name, started=time.time()))
        s.update(status=status, **extra)
        if detail is not None:
            s['detail'] = detail
        s['elapsed'] = round(time.time() - s['started'], 1)

    def as_dict(self):
        return dict(id=self.id, kind=self.kind, case_id=self.case_id, label=self.label, status=self.status, progress=self.progress,
                    message=self.message, sources=list(self.sources.values()), result=self.result, error=self.error,
                    elapsed=round((self.finished or time.time()) - self.started, 1), cancel_requested=self.cancel.is_set())


class JobManager:
    def __init__(self, workers=4):
        self.pool = ThreadPoolExecutor(max_workers=workers, thread_name_prefix='aml-job')
        self.jobs = {}
        self.lock = threading.Lock()

    def submit(self, kind, fn, case_id=None, label=''):
        job = Job(kind, case_id, label)
        with self.lock:
            self.jobs[job.id] = job
            # Keep bounded results per user. Do not evict long-running jobs.
            finished = [k for k, item in self.jobs.items() if item.finished and item.owner == job.owner]
            for k in finished[:-19]:
                del self.jobs[k]

        def run():
            job.status = 'running'
            try:
                job.result = fn(job)
                job.status = 'cancelled' if job.cancel.is_set() else 'completed'
                job.progress = 100
            except Exception as e:
                job.status = 'failed'
                job.error = str(e)[:500] or e.__class__.__name__
                job.trace = traceback.format_exc()[-2000:]
            finally:
                job.finished = time.time()
        self.pool.submit(contextvars.copy_context().run, run)   # keeps the signed-in user and IP for the audit trail
        return job

    def get(self, jid):
        with self.lock:
            job = self.jobs.get(jid)
            return job if job and job.owner == CURRENT_ACTOR.get() else None

    def active(self):
        with self.lock:
            return [j.as_dict() for j in self.jobs.values()
                    if j.owner == CURRENT_ACTOR.get() and j.status in ('queued', 'running')]
