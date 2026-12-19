import asyncio

from unittest.mock import Mock
from uuid import uuid4

from app.services.job_event_service import JobEventService


async def test_job_event_service():

    job_id = uuid4()
    user_id = uuid4()

    queued = {
        "job_id": str(job_id),
        "status": "QUEUED",
        "output_message_id": None
    }

    processing = {
        "job_id": str(job_id),
        "status": "PROCESSING",
        "output_message_id": None
    }

    completed = {
        "job_id": str(job_id),
        "status": "COMPLETED",
        "output_message_id": str(uuid4())
    }

    service = JobEventService(
        poll_interval=0.01
    )

    # Simulate database status changes
    service.get_snapshot = Mock(
        side_effect=[
            queued,
            processing,
            completed
        ]
    )

    events = [
        event
        async for event in service.stream(
            job_id=job_id,
            user_id=user_id,
            initial_snapshot=queued
        )
    ]

    # Test 1: Initial event
    assert '"status": "QUEUED"' in events[0]

    print("Initial status event: PASSED")

    # Test 2: Status updates
    assert '"status": "PROCESSING"' in events[1]

    print("Processing status event: PASSED")

    # Test 3: Completion event
    assert '"status": "COMPLETED"' in events[2]

    print("Completion status event: PASSED")

    # Test 4: Duplicate events are ignored
    assert len(events) == 3

    print("Duplicate event protection: PASSED")

    # Test 5: Failed job closes stream immediately
    failed = {
        "job_id": str(job_id),
        "status": "FAILED",
        "error_message": "Test failure"
    }

    service.get_snapshot.reset_mock()

    events = [
        event
        async for event in service.stream(
            job_id=job_id,
            user_id=user_id,
            initial_snapshot=failed
        )
    ]

    assert len(events) == 1

    assert '"status": "FAILED"' in events[0]

    service.get_snapshot.assert_not_called()

    print("Failed job terminal event: PASSED")

    print()
    print("All Job Event Service tests passed!")


if __name__ == "__main__":

    asyncio.run(test_job_event_service())