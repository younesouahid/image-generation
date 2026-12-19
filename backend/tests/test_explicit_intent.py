from unittest.mock import Mock

from app.ai.context_builder import ConversationContext
from app.ai.intent_detector import IntentDetector
from app.models.enums import ChatMode


def test_explicit_intent():

    manager = Mock()

    detector = IntentDetector(manager)

    test_cases = [
        (
            "Generate an image of a cute little lion in the forest",
            ChatMode.IMAGE
        ),
        (
            "Generate a cinematic image of a Moroccan city",
            ChatMode.IMAGE
        ),
        (
            "Create a realistic illustration of a lion",
            ChatMode.IMAGE
        ),
        (
            "Generate a logo for a coffee shop",
            ChatMode.IMAGE
        ),
        (
            "Write me a prompt for a futuristic city",
            ChatMode.CHAT
        ),
        (
            "Generate an image prompt for a mountain",
            ChatMode.CHAT
        ),
        (
            "Create a description of a lion",
            ChatMode.CHAT
        )
    ]

    for prompt, expected in test_cases:

        result = detector.detect(
            context=ConversationContext(
                history=[],
                current_prompt=prompt
            ),
            mode=ChatMode.AUTO
        )

        assert result == expected, (
            f"Expected {expected}, got {result}"
        )

        print(f"PASSED: {prompt} -> {result.value}")

    manager.chat.assert_not_called()

    print("\nAll explicit intent tests passed!")


if __name__ == "__main__":
    test_explicit_intent()