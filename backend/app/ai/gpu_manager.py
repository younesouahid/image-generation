from threading import Lock
from contextlib import contextmanager


class GPUManager:

    def __init__(self):
        self._lock = Lock()

    @contextmanager
    def acquire(self):

        self._lock.acquire()

        try:
            yield

        finally:
            self._lock.release()