from unittest.mock import Mock

from app.ai.context_builder import ConversationContext
from app.ai.intent_detector import IntentDetector
from app.models.enums import ChatMode


def test_intent_detector():

    model_manager = Mock()
    detector = IntentDetector(model_manager)

    context = ConversationContext(
        history=[],
        current_prompt="Generate a futuristic Moroccan city"
    )

    # Test 1: Manual CHAT mode
    result = detector.detect(
        context,
        ChatMode.CHAT
    )

    assert result == ChatMode.CHAT

    model_manager.chat.assert_not_called()

    print("Manual CHAT mode: PASSED")

    # Test 2: Manual IMAGE mode
    result = detector.detect(
        context,
        ChatMode.IMAGE
    )

    assert result == ChatMode.IMAGE

    model_manager.chat.assert_not_called()

    print("Manual IMAGE mode: PASSED")

    # Test 3: Automatic IMAGE classification
    model_manager.chat.return_value = "IMAGE"

    result = detector.detect(
        context,
        ChatMode.AUTO
    )

    assert result == ChatMode.IMAGE

    print("Automatic IMAGE classification: PASSED")

    # Test 4: Automatic CHAT classification
    model_manager.chat.return_value = "CHAT"

    result = detector.detect(
        context,
        ChatMode.AUTO
    )

    assert result == ChatMode.CHAT

    print("Automatic CHAT classification: PASSED")

    # Test 5: Response normalization
    model_manager.chat.return_value = "  image\n"

    result = detector.detect(
        context,
        ChatMode.AUTO
    )

    assert result == ChatMode.IMAGE

    print("Response normalization: PASSED")

    # Test 6: Invalid response fallback
    model_manager.chat.return_value = "Unknown intent"

    result = detector.detect(
        context,
        ChatMode.AUTO
    )

    assert result == ChatMode.CHAT

    print("Invalid response fallback: PASSED")

    print()
    print("All Intent Detector tests passed!")


if __name__ == "__main__":
    test_intent_detector()