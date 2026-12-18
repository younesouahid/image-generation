from dataclasses import dataclass
from pathlib import Path
from typing import Optional

from app.ai.context_builder import ConversationContext
from app.ai.engines.qwen_image import ImageResult
from app.ai.intent_detector import IntentDetector
from app.ai.model_manager import ModelManager, get_model_manager
from app.ai.prompt_enhancer import PromptEnhancer
from app.models.enums import ChatMode, MessageType


@dataclass
class OrchestrationResult:

    intent: ChatMode
    message_type: MessageType
    content: str
    model_used: str

    image: Optional[ImageResult] = None

    original_prompt: Optional[str] = None
    enhanced_prompt: Optional[str] = None
    generation_prompt: Optional[str] = None


class AIOrchestrator:

    def __init__(
        self,
        model_manager: ModelManager,
        intent_detector: IntentDetector,
        prompt_enhancer: PromptEnhancer
    ):

        self.model_manager = model_manager
        self.intent_detector = intent_detector
        self.prompt_enhancer = prompt_enhancer

        prompt_path = (
            Path(__file__).resolve().parent
            / "prompts"
            / "chat.txt"
        )

        self.system_prompt = prompt_path.read_text(
            encoding="utf-8"
        ).strip()

    def process(
        self,
        context: ConversationContext,
        mode: ChatMode = ChatMode.AUTO,
        width: int = 512,
        height: int = 512,
        seed: Optional[int] = None,
        prompt_enhancement: bool = True,
        max_new_tokens: int = 512
    ) -> OrchestrationResult:

        if not context.current_prompt.strip():
            raise ValueError("Prompt cannot be empty.")

        # Step 1: Detect intent
        intent = self.intent_detector.detect(
            context=context,
            mode=mode
        )

        # Step 2: Route to the appropriate operation
        if intent == ChatMode.CHAT:

            return self._process_chat(
                context=context,
                max_new_tokens=max_new_tokens
            )

        if intent == ChatMode.IMAGE:

            return self._process_image(
                context=context,
                width=width,
                height=height,
                seed=seed,
                prompt_enhancement=prompt_enhancement
            )

        raise ValueError(f"Unsupported intent: {intent}")

    def _process_chat(
        self,
        context: ConversationContext,
        max_new_tokens: int
    ) -> OrchestrationResult:

        messages = context.to_messages(
            system_prompt=self.system_prompt
        )

        response = self.model_manager.chat(
            messages=messages,
            max_new_tokens=max_new_tokens
        )

        return OrchestrationResult(
            intent=ChatMode.CHAT,
            message_type=MessageType.TEXT,
            content=response,
            model_used="Qwen2.5-1.5B-Instruct"
        )

    def _process_image(
        self,
        context: ConversationContext,
        width: int,
        height: int,
        seed: Optional[int],
        prompt_enhancement: bool
    ) -> OrchestrationResult:

        original_prompt = context.current_prompt.strip()

        # Step 1: Prepare the image prompt
        generation_prompt = self.prompt_enhancer.enhance(
            context=context,
            enabled=prompt_enhancement
        )

        # Step 2: Generate image
        image_result = self.model_manager.generate_image(
            prompt=generation_prompt,
            width=width,
            height=height,
            seed=seed
        )

        # Step 3: Construct the standardized result
        return OrchestrationResult(
            intent=ChatMode.IMAGE,
            message_type=MessageType.MIXED,
            content="Your image has been generated successfully.",
            model_used=image_result.model_name,
            image=image_result,
            original_prompt=original_prompt,
            enhanced_prompt=(
                generation_prompt
                if generation_prompt != original_prompt
                else None
            ),
            generation_prompt=generation_prompt
        )


def get_orchestrator() -> AIOrchestrator:

    model_manager = get_model_manager()

    return AIOrchestrator(
        model_manager=model_manager,
        intent_detector=IntentDetector(model_manager),
        prompt_enhancer=PromptEnhancer(model_manager)
    )