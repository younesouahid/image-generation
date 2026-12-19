from collections.abc import Callable

from transformers import TextStreamer


class CallbackTextStreamer(TextStreamer):

    def __init__(
        self,
        tokenizer,
        on_chunk: Callable[[str], None]
    ):

        super().__init__(
            tokenizer,
            skip_prompt=True,
            skip_special_tokens=True
        )

        self.on_chunk = on_chunk

    def on_finalized_text(
        self,
        text: str,
        stream_end: bool = False
    ) -> None:

        if text:

            self.on_chunk(text)