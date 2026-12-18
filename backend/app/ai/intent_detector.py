import json
import logging

from pathlib import Path

from app.ai.context_builder import ConversationContext
from app.ai.model_manager import ModelManager
from app.models.enums import ChatMode


logger = logging.getLogger(__name__)


class IntentDetector:

    def __init__(self, model_manager: ModelManager):

        self.model_manager = model_manager

        prompts_dir = (
            Path(__file__).resolve().parent / "prompts"
        )

        self.direct_prompt = (
            prompts_dir / "intent.txt"
        ).read_text(encoding="utf-8").strip()

        self.contextual_prompt = (
            prompts_dir / "intent_context.txt"
        ).read_text(encoding="utf-8").strip()

    def detect(
        self,
        context: ConversationContext,
        mode: ChatMode = ChatMode.AUTO
    ) -> ChatMode:

        # Skip classification for manual modes
        if mode == ChatMode.CHAT:
            return ChatMode.CHAT

        if mode == ChatMode.IMAGE:
            return ChatMode.IMAGE

        # Select classification strategy
        if context.history or context.latest_image_prompt:

            messages = self._build_contextual_messages(
                context
            )

        else:

            messages = self._build_direct_messages(
                context
            )

        response = self.model_manager.chat(
            messages=messages,
            max_new_tokens=16
        )

        print(f"Raw classifier response: {response!r}")

        intent = self._parse_response(response)

        logger.info("Detected intent: %s", intent.value)

        return intent

    def _build_direct_messages(
        self,
        context: ConversationContext
    ) -> list[dict[str, str]]:

        return [
            {
                "role": "system",
                "content": self.direct_prompt
            },
            {
                "role": "user",
                "content": context.current_prompt
            }
        ]

    def _build_contextual_messages(
        self,
        context: ConversationContext
    ) -> list[dict[str, str]]:

        classification_input = {
            "conversation_history": context.history[-4:],
            "latest_image_prompt": context.latest_image_prompt,
            "latest_request": context.current_prompt
        }

        return [
            {
                "role": "system",
                "content": self.contextual_prompt
            },
            {
                "role": "user",
                "content": json.dumps(
                    classification_input,
                    ensure_ascii=False
                )
            }
        ]

    @staticmethod
    def _parse_response(response: str) -> ChatMode:

        normalized = (
            response.strip()
            .upper()
            .strip("`*\"' .!")
        )

        if normalized == "IMAGE":
            return ChatMode.IMAGE

        if normalized == "CHAT":
            return ChatMode.CHAT

        logger.warning(
            "Invalid intent classification. Falling back to CHAT."
        )

        return ChatMode.CHAT