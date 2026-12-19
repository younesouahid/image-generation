from threading import Event
from unittest.mock import Mock, patch

from app.workers.generation_worker import GenerationWorker


def test_generation_worker():

    service = Mock()

    job_processed = Event()

    def process_next_job():

        job_processed.set()

        return None

    service.process_next_job.side_effect = (
        process_next_job
    )

    worker = GenerationWorker(
        generation_service=service,
        poll_interval=0.1
    )

    with patch.object(
        worker,
        "_recover_interrupted_jobs"
    ) as recovery:

        try:

            # Test 1: Start worker
            worker.start()

            assert worker.running

            recovery.assert_called_once()

            print("Worker startup: PASSED")

            # Test 2: Automatic job polling
            assert job_processed.wait(timeout=5)

            service.process_next_job.assert_called()

            print("Automatic job polling: PASSED")

            # Test 3: Prevent duplicate worker startup
            worker.start()

            recovery.assert_called_once()

            print("Duplicate startup protection: PASSED")

        finally:

            worker.stop()

        # Test 4: Graceful shutdown
        assert not worker.running

        print("Worker shutdown: PASSED")

    print()
    print("All Generation Worker tests passed!")


if __name__ == "__main__":
    test_generation_worker()