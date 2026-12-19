import json
import logging
import re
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

        # 1. Manual modes have the highest priority
        if mode == ChatMode.CHAT:
            return ChatMode.CHAT

        if mode == ChatMode.IMAGE:
            return ChatMode.IMAGE

        # 2. Detect explicit requests using deterministic rules
        explicit_intent = self._detect_explicit_intent(
            context.current_prompt
        )

        if explicit_intent is not None:

            logger.info(
                "Intent detected by rule: %s",
                explicit_intent.value
            )

            return explicit_intent

        # 3. Use Qwen for more complex requests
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

        return self._parse_response(response)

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

    @staticmethod
    def _detect_explicit_intent(
        prompt: str
    ) -> ChatMode | None:

        normalized = prompt.strip().lower()

        command = re.match(
            r"^(?:please[,\s]+)?"
            r"(generate|create|draw|render|produce|"
            r"make|design|write|draft|suggest|provide|give)"
            r"\s+(.+)",
            normalized
        )

        if not command:
            return None

        verb = command.group(1)
        subject = command.group(2)

        # Identify the first recognizable requested output
        match = re.match(
            r"(?:(?:me|us)\s+)?"
            r"(?:(?:a|an|the|another|some)\s+)?"
            r"(?:[\w-]+\s+){0,4}?"
            r"(?P<kind>"
            r"image|picture|illustration|artwork|logo|"
            r"portrait|poster|painting|drawing|"
            r"prompt|description|caption|story|"
            r"explanation|instructions|ideas?"
            r")\b",
            subject
        )

        if not match:
            return None

        kind = match.group("kind")

        text_outputs = {
            "prompt",
            "description",
            "caption",
            "story",
            "explanation",
            "instructions",
            "idea",
            "ideas"
        }

        if kind in text_outputs:
            return ChatMode.CHAT

        # Avoid confusing "image prompt" with image generation
        remaining = subject[match.end():].strip()

        if re.match(
            r"^(prompt|description|caption|guide|tutorial)\b",
            remaining
        ):
            return ChatMode.CHAT

        image_verbs = {
            "generate",
            "create",
            "draw",
            "render",
            "produce",
            "make",
            "design"
        }

        if verb in image_verbs:
            return ChatMode.IMAGE

        return None