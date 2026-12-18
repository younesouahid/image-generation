from dataclasses import dataclass
from typing import Optional
from uuid import UUID

from app.repositories.message_repository import MessageRepository


@dataclass
class ConversationContext:

    history: list[dict[str, str]]
    current_prompt: str
    latest_image_prompt: Optional[str] = None

    def to_messages(
        self,
        system_prompt: str
    ) -> list[dict[str, str]]:

        return [
            {
                "role": "system",
                "content": system_prompt
            },
            *self.history,
            {
                "role": "user",
                "content": self.current_prompt
            }
        ]


class ContextBuilder:

    def __init__(
        self,
        message_repository: MessageRepository,
        max_history_messages: int = 10,
        max_history_chars: int = 2000
    ):
        self.message_repository = message_repository
        self.max_history_messages = max_history_messages
        self.max_history_chars = max_history_chars

    def build(
        self,
        chat_id: UUID,
        user_id: UUID,
        current_prompt: str,
        current_message_id: Optional[UUID] = None
    ) -> ConversationContext:

        messages = self.message_repository.find_recent_context(
            chat_id=chat_id,
            user_id=user_id,
            limit=self.max_history_messages + 1
        )

        # Prevent duplicating the current request
        messages = [
            message
            for message in messages
            if message.id != current_message_id
        ][-self.max_history_messages:]

        history = []
        remaining_chars = self.max_history_chars

        latest_image_prompt = self._extract_latest_image_prompt(
            messages
        )

        # Prioritize the most recent messages
        for message in reversed(messages):

            role = message.role.value.lower()

            if role not in ("user", "assistant"):
                continue

            content = self._format_message(message)

            if not content:
                continue

            if remaining_chars <= 0:
                break

            content = content[:remaining_chars]

            history.append({
                "role": role,
                "content": content
            })

            remaining_chars -= len(content)

        # Restore chronological order
        history.reverse()

        return ConversationContext(
            history=history,
            current_prompt=current_prompt,
            latest_image_prompt=latest_image_prompt
        )

    @staticmethod
    def _format_message(message) -> str:

        content = message.content or ""

        if message.role.value.lower() == "assistant":

            for image in message.images:

                prompt = (
                    image.enhanced_prompt
                    or image.original_prompt
                )

                if prompt:
                    content += (
                        f"\n[Previously generated image "
                        f"description: {prompt}]"
                    )

        return content.strip()

    @staticmethod
    def _extract_latest_image_prompt(
        messages
    ) -> Optional[str]:

        for message in reversed(messages):

            if message.role.value.lower() != "assistant":
                continue

            for image in reversed(message.images):

                prompt = (
                    image.enhanced_prompt
                    or image.original_prompt
                )

                if prompt:
                    return prompt

        return None