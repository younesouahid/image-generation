import os
import time
import uuid
import secrets
import subprocess

from pathlib import Path
from dataclasses import dataclass

from app.core.config import get_settings


@dataclass
class ImageResult:

    file_path: str
    absolute_path: Path
    width: int
    height: int
    seed: int
    generation_time: float
    model_name: str


class QwenImageEngine:

    MODEL_NAME = "Qwen-Image-2.1-Turbo-Q4_K"

    SIGMAS = (
        "1.0,0.978453,0.95418,0.926626,"
        "0.89508,0.845148,0.704534,"
        "0.414568,0.0"
    )

    def __init__(self):

        self.settings = get_settings()

        self.models_dir = self.settings.models_path

        self.output_dir = (
            self.settings.outputs_path / "images"
        )

        self.sd_cli = (
            self.models_dir
            / "stable-diffusion"
            / "sd-cli.exe"
        )

        self.model = (
            self.models_dir
            / "qwen-image-2.1-turbo-Q4_K.gguf"
        )

        self.encoder = (
            self.models_dir
            / "Qwen3-VL-8B-Instruct-UD-Q4_K_XL.gguf"
        )

        self.vae = (
            self.models_dir
            / "qwen_image_2.1_vae_bf16.safetensors"
        )

        self.cuda_dir = (
            self.models_dir / "cuda-runtime"
        )

    def validate_files(self) -> None:

        for file in [
            self.sd_cli,
            self.model,
            self.encoder,
            self.vae
        ]:

            if not file.is_file():
                raise FileNotFoundError(
                    f"Required file not found: {file}"
                )

        if not self.cuda_dir.is_dir():
            raise FileNotFoundError(
                "CUDA runtime directory missing"
            )

    def generate(
        self,
        prompt: str,
        width: int = 512,
        height: int = 512,
        seed: int | None = None
    ) -> ImageResult:

        self.validate_files()

        prompt = prompt.strip()

        if not prompt:
            raise ValueError("Prompt cannot be empty")

        if width not in (512, 768, 1024):
            raise ValueError("Invalid image width")

        if height not in (512, 768, 1024):
            raise ValueError("Invalid image height")

        if seed is None:
            seed = secrets.randbelow(2**31 - 1)

        if not 0 <= seed < 2**31:
            raise ValueError("Invalid seed")

        self.output_dir.mkdir(
            parents=True,
            exist_ok=True
        )

        filename = f"{uuid.uuid4().hex}.png"
        output = self.output_dir / filename

        env = os.environ.copy()

        env["PATH"] = (
            str(self.cuda_dir)
            + os.pathsep
            + env["PATH"]
        )

        command = [
            str(self.sd_cli),

            "--diffusion-model", str(self.model),
            "--llm", str(self.encoder),
            "--vae", str(self.vae),

            "--auto-fit", "on",
            "--max-vram", str(self.settings.max_vram_gb),

            "--steps", "8",
            "--cfg-scale", "1.0",
            "--sampling-method", "euler",
            "--sigmas", self.SIGMAS,

            "--diffusion-fa",
            "--vae-tiling",

            "--seed", str(seed),
            "-W", str(width),
            "-H", str(height),

            "-p", prompt,
            "-o", str(output)
        ]

        print("Starting Qwen Image generation...")

        start = time.perf_counter()

        try:
            subprocess.run(
                command,
                env=env,
                cwd=self.sd_cli.parent,
                check=True,
                timeout=self.settings.image_generation_timeout
            )

            duration = time.perf_counter() - start

            if not output.is_file() or output.stat().st_size == 0:
                raise RuntimeError(
                    "No valid output file was created"
                )

            relative_path = output.relative_to(
                self.settings.outputs_path
            ).as_posix()

            return ImageResult(
                file_path=relative_path,
                absolute_path=output,
                width=width,
                height=height,
                seed=seed,
                generation_time=round(duration, 2),
                model_name=self.MODEL_NAME
            )

        except Exception:
            output.unlink(missing_ok=True)
            raise