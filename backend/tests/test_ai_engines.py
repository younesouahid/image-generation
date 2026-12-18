from app.ai.model_manager import get_model_manager


def test_ai_engines():

    manager = get_model_manager()

    messages = [
        {
            "role": "system",
            "content": "You are a helpful creative assistant."
        },
        {
            "role": "user",
            "content": "Describe a beautiful futuristic Moroccan city."
        }
    ]

    try:
        # Test 1: Conversational AI
        print("\n=== TEST 1: CHAT ===")

        response = manager.chat(
            messages=messages,
            max_new_tokens=128
        )

        print(response)

        # Test 2: Image generation
        print("\n=== TEST 2: IMAGE ===")

        result = manager.generate_image(
            prompt=(
                "A futuristic Moroccan city with traditional "
                "architecture, sunset, cinematic lighting, "
                "photorealistic, highly detailed"
            ),
            width=512,
            height=512
        )

        print("Generated image:", result.absolute_path)
        print("Generation time:", result.generation_time)
        print("Seed:", result.seed)

        # Test 3: Reload conversational model
        print("\n=== TEST 3: CHAT AGAIN ===")

        response = manager.chat(
            messages=[
                {
                    "role": "user",
                    "content": "Hello! Are you ready to help me?"
                }
            ],
            max_new_tokens=64
        )

        print(response)

        print("\nAll AI engine tests completed!")

    finally:
        manager.shutdown()


if __name__ == "__main__":
    test_ai_engines()