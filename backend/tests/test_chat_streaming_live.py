import time

from app.ai.model_manager import get_model_manager


def test_live():

    manager = get_model_manager()

    chunks = []

    def on_chunk(text: str):

        chunks.append(text)

        print(
            text,
            end="",
            flush=True
        )

    messages = [
        {
            "role": "system",
            "content": "You are a helpful AI assistant."
        },
        {
            "role": "user",
            "content": (
                "Explain the difference between "
                "FastAPI and Spring Boot with a simple example."
            )
        }
    ]

    try:

        print("\n========== STREAMING TEST ==========\n")

        start = time.perf_counter()

        response = manager.chat(
            messages=messages,
            max_new_tokens=256,
            on_chunk=on_chunk
        )

        duration = time.perf_counter() - start

        print("\n\n========== STREAMING RESULT ==========\n")

        streamed_text = "".join(chunks)

        assert chunks, "No text chunks received."

        assert response.strip(), "Final response is empty."

        print("Chunks received:", len(chunks))

        print(
            "Generation time:",
            round(duration, 2),
            "seconds"
        )

        print(
            "Stream and final response match:",
            streamed_text.strip() == response.strip()
        )

        print("\nStreaming generation: PASSED")

        # Test traditional non-streaming operation
        print("\n========== NON-STREAMING TEST ==========\n")

        response = manager.chat(
            messages=[
                {
                    "role": "user",
                    "content": "Say hello in one sentence."
                }
            ],
            max_new_tokens=32
        )

        assert response.strip()

        print(response)

        print("\nNon-streaming generation: PASSED")

        print("\nAll live streaming tests passed!")

    finally:

        manager.shutdown()


if __name__ == "__main__":
    test_live()