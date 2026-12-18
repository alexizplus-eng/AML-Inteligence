"""Coordination for a single desktop service per data directory.

The launcher process owns the lock. Other launchers only request a window.
A token-protected open response tracks the real browser window, including when
Chromium delegates the window to an already-running process.
"""
import asyncio
import errno
import os
from pathlib import Path
import threading
import time
from contextlib import contextmanager


class DesktopInstance:
    def __init__(self, directory):
        self.path = Path(directory) / 'desktop.lock'
        self.signal = self.path.with_name('desktop.open')
        self.handle = None
        self._last = self._stamp()

    def _stamp(self):
        try:
            return self.signal.stat().st_mtime_ns
        except FileNotFoundError:
            return None

    def claim(self):
        handle = self.path.open('a+b')
        try:
            if os.name == 'nt':
                import msvcrt
                handle.seek(0)
                msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as exc:
            handle.close()
            if exc.errno not in (errno.EACCES,errno.EAGAIN,errno.EDEADLK):
                raise
            self.signal.touch()
            return False
        self.handle = handle
        return True

    def requested(self):
        stamp = self._stamp()
        if stamp is None or stamp == self._last:
            return False
        self._last = stamp
        return True

    def close(self):
        if self.handle is not None:
            self.handle.close()
            self.handle = None


class DesktopWindows:
    def __init__(self, shutdown, clock=time.monotonic):
        self.clock = clock
        self.shutdown = shutdown
        self._lock = threading.Lock()
        self.connected = 0
        self.seen = False
        self.idle_since = None
        self.opened = None

    def opening(self):
        with self._lock:
            self.opened = self.clock()
            self.idle_since = self.opened

    @contextmanager
    def window(self):
        with self._lock:
            self.connected += 1
            self.seen = True
        try:
            yield
        finally:
            with self._lock:
                self.connected -= 1
                if not self.connected:
                    self.idle_since = self.clock()

    def expired(self):
        with self._lock:
            if self.connected or self.idle_since is None:
                return False
            # Allow for startup, process handoff, page refresh and transient disconnects.
            return self.clock()-self.idle_since >= (15 if self.seen else 120)

    async def stream(self, request):
        with self.window():
            while not self.shutdown.is_set() and not await request.is_disconnected():
                yield b'open\n'
                await asyncio.sleep(2)
