from app.ai.context_builder import ConversationContext
from app.ai.intent_detector import IntentDetector
from app.ai.model_manager import get_model_manager
from app.models.enums import ChatMode


def test_live():

    manager = get_model_manager()
    detector = IntentDetector(manager)

    test_cases = [
        ("Hello, how are you?", ChatMode.CHAT),

        (
            "Generate a cinematic image of a Moroccan city",
            ChatMode.IMAGE
        ),

        (
            "Explain how diffusion models work",
            ChatMode.CHAT
        ),

        (
            "Create a realistic illustration of a lion",
            ChatMode.IMAGE
        ),

        (
            "Write me a prompt for a futuristic city",
            ChatMode.CHAT
        ),

        (
            "Generate a logo for a coffee shop",
            ChatMode.IMAGE
        ),
    ]

    passed = 0

    try:

        for prompt, expected in test_cases:

            context = ConversationContext(
                history=[],
                current_prompt=prompt
            )

            result = detector.detect(
                context,
                ChatMode.AUTO
            )

            success = result == expected

            if success:
                passed += 1

            print(f"Prompt: {prompt}")
            print(f"Expected: {expected.value}")
            print(f"Detected: {result.value}")
            print(f"Result: {'PASSED' if success else 'FAILED'}")
            print("-" * 50)

        # Test contextual image request
        context = ConversationContext(
            history=[
                {
                    "role": "user",
                    "content": "Generate a futuristic city"
                },
                {
                    "role": "assistant",
                    "content": (
                        "Here is your generated image. "
                        "[Previously generated image description: "
                        "A futuristic city at sunset]"
                    )
                }
            ],
            current_prompt="Make another version at night",
            latest_image_prompt="A futuristic city at sunset"
        )

        result = detector.detect(context)

        success = result == ChatMode.IMAGE

        if success:
            passed += 1

        print("Contextual image request:")
        print(f"Detected: {result.value}")
        print(f"Result: {'PASSED' if success else 'FAILED'}")

        total = len(test_cases) + 1

        print()
        print(f"Classification score: {passed}/{total}")

    finally:
        manager.shutdown()


if __name__ == "__main__":
    test_live()