from unittest.mock import Mock

from app.ai.engines.callback_streamer import (
    CallbackTextStreamer
)


def test_callback_streamer():

    tokenizer = Mock()

    chunks = []

    streamer = CallbackTextStreamer(
        tokenizer=tokenizer,
        on_chunk=chunks.append
    )

    # Test 1: Forward generated text
    streamer.on_finalized_text("Hello")

    assert chunks == ["Hello"]

    print("Text forwarding: PASSED")

    # Test 2: Ignore empty chunks
    streamer.on_finalized_text("")

    assert len(chunks) == 1

    print("Empty chunk protection: PASSED")

    # Test 3: Forward final text
    streamer.on_finalized_text(
        " world!",
        stream_end=True
    )

    assert "".join(chunks) == "Hello world!"

    print("Final chunk handling: PASSED")

    print()
    print("All Callback Streamer tests passed!")


if __name__ == "__main__":
    test_callback_streamer()