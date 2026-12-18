from types import SimpleNamespace
from unittest.mock import Mock
from uuid import uuid4

from app.ai.context_builder import ContextBuilder


def test_context_builder():

    chat_id = uuid4()
    user_id = uuid4()

    image = SimpleNamespace(
        original_prompt="A futuristic Moroccan city",
        enhanced_prompt=(
            "A futuristic Moroccan city with cinematic "
            "lighting and traditional architecture"
        )
    )

    messages = [
        SimpleNamespace(
            id=uuid4(),
            role=SimpleNamespace(value="USER"),
            content="Generate a futuristic Moroccan city",
            images=[]
        ),
        SimpleNamespace(
            id=uuid4(),
            role=SimpleNamespace(value="ASSISTANT"),
            content="Here is your generated image.",
            images=[image]
        )
    ]

    repository = Mock()
    repository.find_recent_context.return_value = messages

    builder = ContextBuilder(repository)

    context = builder.build(
        chat_id=chat_id,
        user_id=user_id,
        current_prompt="Generate another version at night"
    )

    assert len(context.history) == 2

    assert context.history[0]["role"] == "user"

    assert context.latest_image_prompt == image.enhanced_prompt

    formatted_messages = context.to_messages(
        "You are a creative AI assistant."
    )

    assert len(formatted_messages) == 4

    assert formatted_messages[0]["role"] == "system"

    assert formatted_messages[-1]["content"] == (
        "Generate another version at night"
    )

    print("Conversation context:")
    print()

    for message in formatted_messages:
        print(f"{message['role']}: {message['content']}")

    print()
    print("Latest image prompt:")
    print(context.latest_image_prompt)

    # Test empty conversation
    repository.find_recent_context.return_value = []

    empty_context = builder.build(
        chat_id=chat_id,
        user_id=user_id,
        current_prompt="Hello"
    )

    assert empty_context.history == []
    assert empty_context.latest_image_prompt is None

    # Test prevention of duplicate current messages
    repository.find_recent_context.return_value = messages

    duplicate_context = builder.build(
        chat_id=chat_id,
        user_id=user_id,
        current_prompt=messages[0].content,
        current_message_id=messages[0].id
    )

    assert len(duplicate_context.history) == 1

    print()
    print("All Context Builder tests passed!")


if __name__ == "__main__":
    test_context_builder()