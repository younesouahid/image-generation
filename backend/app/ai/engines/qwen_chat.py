import gc

from collections.abc import Callable

import torch

from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer
)

from app.core.config import get_settings

from app.ai.engines.callback_streamer import (
    CallbackTextStreamer
)


class QwenChatEngine:

    def __init__(self, settings=None):

        self.settings = (
            settings
            if settings is not None
            else get_settings()
        )

        self.model_path = (
            self.settings.models_path
            / "Qwen2.5-1.5B-Instruct"
        )

        self.model = None
        self.tokenizer = None

        self.device = (
            "cuda:0"
            if torch.cuda.is_available()
            else "cpu"
        )

    # Load the model into memory
    def load(self) -> None:

        if (
            self.model is not None
            and self.tokenizer is not None
        ):

            return

        if not self.model_path.is_dir():

            raise FileNotFoundError(
                f"Qwen Chat model not found: {self.model_path}"
            )

        print(f"Loading Qwen Chat on {self.device}...")

        try:

            dtype = (
                torch.float16
                if self.device.startswith("cuda")
                else torch.float32
            )

            self.tokenizer = AutoTokenizer.from_pretrained(
                str(self.model_path),
                local_files_only=True
            )

            self.model = AutoModelForCausalLM.from_pretrained(
                str(self.model_path),
                torch_dtype=dtype,
                device_map={"": self.device},
                local_files_only=True
            )

            self.model.eval()

            print("Qwen Chat loaded successfully.")

        except Exception:

            self.unload()

            raise

    # Generate a text response with optional streaming
    def generate(
        self,
        messages: list[dict[str, str]],
        max_new_tokens: int = 512,
        on_chunk: Callable[[str], None] | None = None
    ) -> str:

        # Validate token generation limit
        if not 1 <= max_new_tokens <= 1024:

            raise ValueError(
                "max_new_tokens must be between 1 and 1024."
            )

        # Load model if necessary
        self.load()

        # Apply Qwen conversation template
        text = self.tokenizer.apply_chat_template(
            messages,
            tokenize=False,
            add_generation_prompt=True
        )

        # Tokenize conversation
        model_inputs = self.tokenizer(
            [text],
            return_tensors="pt"
        ).to(self.device)

        input_length = (
            model_inputs.input_ids.shape[1]
        )

        # Protect GPU memory
        if input_length > 2048:

            raise ValueError(
                "Conversation exceeds the maximum "
                "input context of 2048 tokens."
            )

        # Optional streaming configuration
        generation_kwargs = {}

        if on_chunk is not None:

            generation_kwargs["streamer"] = (
                CallbackTextStreamer(
                    tokenizer=self.tokenizer,
                    on_chunk=on_chunk
                )
            )

        # Generate response
        with torch.inference_mode():

            generated_ids = self.model.generate(
                **model_inputs,
                max_new_tokens=max_new_tokens,
                pad_token_id=self.tokenizer.eos_token_id,
                **generation_kwargs
            )

        # Remove input prompt tokens
        generated_ids = generated_ids[
            :,
            input_length:
        ]

        # Decode generated response
        response = self.tokenizer.batch_decode(
            generated_ids,
            skip_special_tokens=True
        )[0]

        return response.strip()

    # Unload model and release memory
    def unload(self) -> None:

        was_loaded = (
            self.model is not None
            or self.tokenizer is not None
        )

        self.model = None
        self.tokenizer = None

        gc.collect()

        if torch.cuda.is_available():

            torch.cuda.empty_cache()

        if was_loaded:

            print("Qwen Chat model unloaded.")