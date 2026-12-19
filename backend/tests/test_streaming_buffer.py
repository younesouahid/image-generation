from uuid import uuid4

from app.ai.streaming_buffer import TextStreamBuffer


def test_streaming_buffer():

    buffer = TextStreamBuffer()

    job_1 = uuid4()
    job_2 = uuid4()

    # Test 1: Append text
    buffer.append(job_1, "Hello")

    assert buffer.get_text(job_1) == "Hello"

    print("Append text: PASSED")

    # Test 2: Accumulate streamed chunks
    buffer.append(job_1, " world!")

    assert buffer.get_text(job_1) == "Hello world!"

    print("Text accumulation: PASSED")

    # Test 3: Separate jobs
    buffer.append(job_2, "Another response")

    assert buffer.get_text(job_2) == "Another response"

    assert buffer.get_text(job_1) == "Hello world!"

    print("Job isolation: PASSED")

    # Test 4: Ignore empty chunks
    buffer.append(job_1, "")

    assert buffer.get_text(job_1) == "Hello world!"

    print("Empty chunk handling: PASSED")

    # Test 5: Buffer cleanup
    buffer.clear(job_1)

    assert buffer.get_text(job_1) == ""

    assert buffer.get_text(job_2) == "Another response"

    print("Buffer cleanup: PASSED")

    print()
    print("All Streaming Buffer tests passed!")


if __name__ == "__main__":
    test_streaming_buffer()