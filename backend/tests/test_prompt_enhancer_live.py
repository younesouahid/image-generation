from app.ai.context_builder import ConversationContext
from app.ai.model_manager import get_model_manager
from app.ai.prompt_enhancer import PromptEnhancer


def test_live():

    manager = get_model_manager()

    enhancer = PromptEnhancer(manager)

    test_cases = [
        ConversationContext(
            history=[],
            current_prompt="A futuristic Moroccan city at night"
        ),

        ConversationContext(
            history=[],
            current_prompt=(
                "Un chat blanc dans un jardin marocain"
            )
        ),

        ConversationContext(
            history=[],
            current_prompt=(
                "A minimalist logo for a coffee shop "
                "named Atlas Coffee"
            )
        ),

        ConversationContext(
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
            current_prompt="Make another version in blue at night",
            latest_image_prompt=(
                "A red sports car parked on a mountain road"
            )
        )
    ]

    try:

        for index, context in enumerate(test_cases, start=1):

            result = enhancer.enhance(context)

            print(f"\nTest {index}")
            print("-" * 60)

            print("Original prompt:")
            print(context.current_prompt)

            if context.latest_image_prompt:

                print("\nPrevious image:")
                print(context.latest_image_prompt)

            print("\nEnhanced prompt:")
            print(result)

            assert result.strip()

        print("\nAll live enhancement requests completed.")

    finally:
        manager.shutdown()


if __name__ == "__main__":
    test_live()