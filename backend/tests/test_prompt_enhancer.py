import json

from unittest.mock import Mock

from app.ai.context_builder import ConversationContext
from app.ai.prompt_enhancer import PromptEnhancer


def test_prompt_enhancer():

    model_manager = Mock()

    enhancer = PromptEnhancer(model_manager)

    context = ConversationContext(
        history=[],
        current_prompt="A futuristic city"
    )

    # Test 1: Enhancement disabled
    result = enhancer.enhance(
        context,
        enabled=False
    )

    assert result == "A futuristic city"

    model_manager.chat.assert_not_called()

    print("Disabled enhancement: PASSED")

    # Test 2: Normal enhancement
    model_manager.chat.return_value = (
        "A futuristic city with illuminated skyscrapers, "
        "cinematic lighting and detailed architecture."
    )

    result = enhancer.enhance(context)

    assert result.startswith("A futuristic city")

    print("Normal enhancement: PASSED")

    # Test 3: Response cleaning
    model_manager.chat.return_value = (
        "Enhanced prompt: A beautiful mountain landscape"
    )

    result = enhancer.enhance(context)

    assert result == "A beautiful mountain landscape"

    print("Response cleaning: PASSED")

    # Test 4: Empty response fallback
    model_manager.chat.return_value = " "

    result = enhancer.enhance(context)

    assert result == context.current_prompt

    print("Empty response fallback: PASSED")

    # Test 5: Contextual enhancement
    contextual_request = ConversationContext(
        history=[
            {
                "role": "user",
                "content": "Generate a red sports car"
            },
            {
                "role": "assistant",
                "content": "Here is your generated image."
            }
        ],
        current_prompt="Make another version in blue",
        latest_image_prompt="A red sports car"
    )

    model_manager.chat.return_value = (
        "A blue sports car with realistic reflections "
        "and detailed automotive photography."
    )

    result = enhancer.enhance(contextual_request)

    assert "blue" in result.lower()

    sent_messages = (
        model_manager.chat.call_args.kwargs["messages"]
    )

    sent_context = json.loads(
        sent_messages[-1]["content"]
    )

    assert sent_context["latest_image_prompt"] == (
        "A red sports car"
    )

    print("Contextual enhancement: PASSED")

    # Test 6: Empty input
    try:

        enhancer.enhance(
            ConversationContext(
                history=[],
                current_prompt="   "
            )
        )

        raise AssertionError("Expected ValueError")

    except ValueError:
        print("Empty input validation: PASSED")

    print()
    print("All Prompt Enhancer tests passed!")


if __name__ == "__main__":
    test_prompt_enhancer()