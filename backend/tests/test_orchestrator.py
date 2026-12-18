from unittest.mock import Mock

from app.ai.context_builder import ConversationContext
from app.ai.orchestrator import AIOrchestrator
from app.models.enums import ChatMode, MessageType


def test_orchestrator():

    manager = Mock()
    detector = Mock()
    enhancer = Mock()

    orchestrator = AIOrchestrator(
        model_manager=manager,
        intent_detector=detector,
        prompt_enhancer=enhancer
    )

    # Test 1: Conversational request
    detector.detect.return_value = ChatMode.CHAT

    manager.chat.return_value = "Hello! How can I help you?"

    context = ConversationContext(
        history=[],
        current_prompt="Hello"
    )

    result = orchestrator.process(context)

    assert result.intent == ChatMode.CHAT
    assert result.message_type == MessageType.TEXT
    assert result.image is None
    assert result.content == "Hello! How can I help you?"

    manager.generate_image.assert_not_called()
    enhancer.enhance.assert_not_called()

    print("Chat orchestration: PASSED")

    # Test 2: Image request
    detector.detect.return_value = ChatMode.IMAGE

    enhancer.enhance.return_value = (
        "A futuristic Moroccan city at night"
    )

    image_result = Mock()
    image_result.file_path = "images/test.png"
    image_result.model_name = "qwen-image-2.1-turbo-Q4_K"

    manager.generate_image.return_value = image_result

    context = ConversationContext(
        history=[],
        current_prompt="Generate a futuristic city"
    )

    result = orchestrator.process(
        context=context,
        width=512,
        height=512,
        seed=42
    )

    assert result.intent == ChatMode.IMAGE
    assert result.message_type == MessageType.MIXED
    assert result.image is image_result

    assert result.original_prompt == (
        "Generate a futuristic city"
    )

    manager.generate_image.assert_called_once_with(
        prompt="A futuristic Moroccan city at night",
        width=512,
        height=512,
        seed=42
    )

    print("Image orchestration: PASSED")

    # Test 3: Disabled prompt enhancement
    enhancer.enhance.return_value = context.current_prompt

    result = orchestrator.process(
        context=context,
        mode=ChatMode.IMAGE,
        prompt_enhancement=False
    )

    enhancer.enhance.assert_called_with(
        context=context,
        enabled=False
    )

    assert result.enhanced_prompt is None

    print("Disabled enhancement: PASSED")

    # Test 4: Empty prompt
    try:

        orchestrator.process(
            ConversationContext(
                history=[],
                current_prompt=" "
            )
        )

        raise AssertionError("Expected ValueError")

    except ValueError:
        print("Empty prompt validation: PASSED")

    print()
    print("All AI Orchestrator tests passed!")


if __name__ == "__main__":
    test_orchestrator()