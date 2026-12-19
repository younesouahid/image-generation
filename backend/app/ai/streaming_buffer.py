from threading import Lock
from uuid import UUID


class TextStreamBuffer:

    def __init__(self):

        self._buffers: dict[UUID, str] = {}

        self._lock = Lock()

    def append(
        self,
        job_id: UUID,
        chunk: str
    ) -> None:

        if not chunk:
            return

        with self._lock:

            self._buffers[job_id] = (
                self._buffers.get(job_id, "")
                + chunk
            )

    def get_text(
        self,
        job_id: UUID
    ) -> str:

        with self._lock:

            return self._buffers.get(
                job_id,
                ""
            )

    def clear(
        self,
        job_id: UUID
    ) -> None:

        with self._lock:

            self._buffers.pop(
                job_id,
                None
            )


# Shared instance
text_stream_buffer = TextStreamBuffer()