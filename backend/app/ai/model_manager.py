from app.ai.gpu_manager import GPUManager

from app.ai.engines.qwen_chat import QwenChatEngine
from app.ai.engines.qwen_image import (
    QwenImageEngine,
    ImageResult
)


class ModelManager:

    def __init__(self):

        self.gpu_manager = GPUManager()

        self.chat_engine = QwenChatEngine()
        self.image_engine = QwenImageEngine()

    def chat(
        self,
        messages: list[dict],
        max_new_tokens: int = 512
    ) -> str:

        with self.gpu_manager.acquire():

            return self.chat_engine.generate(
                messages=messages,
                max_new_tokens=max_new_tokens
            )

    def generate_image(
        self,
        prompt: str,
        width: int = 512,
        height: int = 512,
        seed: int | None = None
    ) -> ImageResult:

        with self.gpu_manager.acquire():

            # Release conversational model before
            # generating the image.
            self.chat_engine.unload()

            return self.image_engine.generate(
                prompt=prompt,
                width=width,
                height=height,
                seed=seed
            )

    def shutdown(self) -> None:

        with self.gpu_manager.acquire():
            self.chat_engine.unload()


# Shared singleton instance
model_manager = ModelManager()


def get_model_manager() -> ModelManager:
    return model_manager