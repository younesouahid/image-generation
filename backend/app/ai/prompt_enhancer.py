import json
import logging

from pathlib import Path

from app.ai.context_builder import ConversationContext
from app.ai.model_manager import ModelManager


logger = logging.getLogger(__name__)


class PromptEnhancer:

    def __init__(self, model_manager: ModelManager):

        self.model_manager = model_manager

        prompt_path = (
            Path(__file__).resolve().parent
            / "prompts"
            / "enhancement.txt"
        )

        self.system_prompt = prompt_path.read_text(
            encoding="utf-8"
        ).strip()

    def enhance(
        self,
        context: ConversationContext,
        enabled: bool = True
    ) -> str:

        original_prompt = context.current_prompt.strip()

        if not original_prompt:
            raise ValueError("Prompt cannot be empty.")

        # Respect user preferences
        if not enabled:
            return original_prompt

        messages = self._build_messages(context)

        response = self.model_manager.chat(
            messages=messages,
            max_new_tokens=192
        )

        enhanced_prompt = self._clean_response(response)

        # Fallback to original prompt if the model
        # returns an empty response
        if not enhanced_prompt:

            logger.warning(
                "Prompt enhancement returned an empty response."
            )

            return original_prompt

        return enhanced_prompt

    def _build_messages(
        self,
        context: ConversationContext
    ) -> list[dict[str, str]]:

        if context.history or context.latest_image_prompt:

            user_content = json.dumps(
                {
                    "conversation_history": context.history[-4:],
                    "latest_image_prompt": context.latest_image_prompt,
                    "latest_request": context.current_prompt
                },
                ensure_ascii=False
            )

        else:

            user_content = context.current_prompt

        return [
            {
                "role": "system",
                "content": self.system_prompt
            },
            {
                "role": "user",
                "content": user_content
            }
        ]

    @staticmethod
    def _clean_response(response: str) -> str:

        cleaned = response.strip()

        prefixes = [
            "Enhanced prompt:",
            "Enhanced image prompt:",
            "Image prompt:",
            "Prompt:"
        ]

        for prefix in prefixes:

            if cleaned.lower().startswith(prefix.lower()):

                cleaned = cleaned[len(prefix):].strip()

                break

        return cleaned