import gc

import torch

from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer
)

from app.core.config import get_settings


class QwenChatEngine:

    MODEL_NAME = "Qwen2.5-1.5B-Instruct"

    def __init__(self):

        self.settings = get_settings()

        self.model_path = (
            self.settings.models_path / self.MODEL_NAME
        )

        self.model = None
        self.tokenizer = None

        self.device = (
            "cuda:0"
            if torch.cuda.is_available()
            else "cpu"
        )

    @property
    def is_loaded(self) -> bool:
        return self.model is not None

    def load(self) -> None:

        if self.is_loaded:
            return

        if not self.model_path.is_dir():
            raise FileNotFoundError(
                f"Chat model not found: {self.model_path}"
            )

        print(f"Loading Qwen Chat on {self.device}...")

        dtype = (
            torch.float16
            if self.device.startswith("cuda")
            else torch.float32
        )

        try:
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

        except Exception:
            self.unload()
            raise

        print("Qwen Chat loaded successfully.")

    def generate(
        self,
        messages: list[dict],
        max_new_tokens: int = 512
    ) -> str:

        if not 1 <= max_new_tokens <= 1024:
            raise ValueError("Invalid max_new_tokens")

        self.load()

        text = self.tokenizer.apply_chat_template(
            messages,
            tokenize=False,
            add_generation_prompt=True
        )

        inputs = self.tokenizer(
            [text],
            return_tensors="pt"
        ).to(self.device)

        # Initial context limit for low VRAM
        if inputs.input_ids.shape[1] > 2048:
            raise ValueError("Conversation context is too long")

        with torch.inference_mode():

            generated_ids = self.model.generate(
                **inputs,
                max_new_tokens=max_new_tokens,
                pad_token_id=self.tokenizer.eos_token_id
            )

        generated_ids = generated_ids[
            :,
            inputs.input_ids.shape[1]:
        ]

        response = self.tokenizer.batch_decode(
            generated_ids,
            skip_special_tokens=True
        )[0]

        return response.strip()

    def unload(self) -> None:

        if not self.is_loaded and self.tokenizer is None:
            return

        self.model = None
        self.tokenizer = None

        gc.collect()

        if torch.cuda.is_available():
            torch.cuda.empty_cache()

        print("Qwen Chat model unloaded.")