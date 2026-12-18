from app.ai.context_builder import ConversationContext
from app.ai.model_manager import get_model_manager
from app.ai.orchestrator import get_orchestrator
from app.models.enums import ChatMode


def test_live():

    manager = get_model_manager()
    orchestrator = get_orchestrator()

    try:

        # Test 1: Chat response
        print("\n========== CHAT TEST ==========\n")

        chat_result = orchestrator.process(
            context=ConversationContext(
                history=[],
                current_prompt="What can you help me create?"
            ),
            mode=ChatMode.AUTO,
            max_new_tokens=128
        )

        assert chat_result.intent == ChatMode.CHAT

        print("Detected intent:", chat_result.intent.value)
        print("Assistant:", chat_result.content)
        print("Model:", chat_result.model_used)

        # Test 2: Image response
        print("\n========== IMAGE TEST ==========\n")

        image_result = orchestrator.process(
            context=ConversationContext(
                history=[],
                current_prompt=(
                    "Generate a futuristic Moroccan city at sunset"
                )
            ),
            mode=ChatMode.AUTO,
            width=512,
            height=512,
            seed=42,
            prompt_enhancement=True
        )

        assert image_result.intent == ChatMode.IMAGE
        assert image_result.image is not None
        assert image_result.image.absolute_path.is_file()

        print("Detected intent:", image_result.intent.value)
        print("Original prompt:", image_result.original_prompt)
        print("Generation prompt:", image_result.generation_prompt)
        print("Model:", image_result.model_used)
        print("Image path:", image_result.image.absolute_path)
        print(
            "Generation time:",
            image_result.image.generation_time
        )

        print("\nAll live orchestration tests passed!")

    finally:
        manager.shutdown()


if __name__ == "__main__":
    test_live()