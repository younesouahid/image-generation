import argparse
import json
import os

import httpx


BASE_URL = "http://127.0.0.1:8000/api/v1"

TERMINAL_STATUSES = {
    "COMPLETED",
    "FAILED",
    "CANCELLED"
}


class APIPipelineTest:

    def __init__(self, token: str):

        self.client = httpx.Client(
            base_url=BASE_URL,
            headers={
                "Authorization": f"Bearer {token}"
            },
            timeout=httpx.Timeout(
                600.0,
                connect=10.0
            )
        )

    def create_chat(self) -> str:

        response = self.client.post(
            "/chats",
            json={
                "title": "Full API integration test",
                "mode": "AUTO"
            }
        )

        response.raise_for_status()

        assert response.status_code == 201

        chat = response.json()

        print("Conversation created:", chat["id"])

        return chat["id"]

    def submit_message(
        self,
        chat_id: str,
        payload: dict
    ) -> str:

        response = self.client.post(
            f"/chats/{chat_id}/messages",
            json=payload
        )

        response.raise_for_status()

        assert response.status_code == 202

        data = response.json()

        print("Job submitted:", data["job_id"])

        return data["job_id"]

    def monitor_job(
        self,
        job_id: str
    ) -> tuple[dict, int]:

        text_events = 0

        last_text = ""

        event_type = None

        data_lines = []

        print("\n========== SSE STREAM ==========\n")

        with self.client.stream(
            "GET",
            f"/jobs/{job_id}/events"
        ) as response:

            response.raise_for_status()

            assert "text/event-stream" in (
                response.headers.get(
                    "content-type",
                    ""
                )
            )

            for line in response.iter_lines():

                # Ignore heartbeat comments
                if line.startswith(":"):
                    continue

                if line.startswith("event:"):

                    event_type = line[6:].strip()

                elif line.startswith("data:"):

                    data_lines.append(
                        line[5:].lstrip()
                    )

                elif line == "" and data_lines:

                    data = json.loads(
                        "\n".join(data_lines)
                    )

                    if event_type == "status":

                        print(
                            "\nJob status:",
                            data["status"]
                        )

                        if (
                            data["status"]
                            in TERMINAL_STATUSES
                        ):

                            return data, text_events

                    elif event_type == "text":

                        current_text = data["text"]

                        # Print only the new portion
                        if current_text.startswith(last_text):

                            new_text = current_text[
                                len(last_text):
                            ]

                            print(
                                new_text,
                                end="",
                                flush=True
                            )

                        else:

                            print(
                                "\n" + current_text,
                                end="",
                                flush=True
                            )

                        last_text = current_text

                        text_events += 1

                    elif event_type == "stream_error":

                        raise RuntimeError(
                            data.get(
                                "detail",
                                "Unknown streaming error"
                            )
                        )

                    event_type = None
                    data_lines = []

        raise RuntimeError(
            "SSE connection closed before generation completed."
        )

    def get_message(
        self,
        message_id: str
    ) -> dict:

        response = self.client.get(
            f"/messages/{message_id}"
        )

        response.raise_for_status()

        return response.json()

    def test_chat(self, chat_id: str):

        print("\n========== CHAT TEST ==========\n")

        job_id = self.submit_message(
            chat_id,
            {
                "content": (
                    "Explain the five SOLID principles "
                    "in object-oriented programming "
                    "and provide a Python example for each."
                ),
                "mode": "CHAT"
            }
        )

        result, text_events = self.monitor_job(
            job_id
        )

        assert result["status"] == "COMPLETED"
        assert result["type"] == "CHAT"

        message = self.get_message(
            result["output_message_id"]
        )

        assert message["role"] == "ASSISTANT"
        assert message["type"] == "TEXT"
        assert message["content"]

        print("\n\n========== CHAT RESULT ==========\n")

        print("Received text events:", text_events)

        assert text_events > 0, (
            "No partial text events received. "
            "Check streaming_enabled or whether "
            "generation finished before connecting."
        )

        print("Assistant response persisted.")

        print("Chat integration: PASSED")

    def test_image(self, chat_id: str):

        print("\n========== IMAGE TEST ==========\n")

        job_id = self.submit_message(
            chat_id,
            {
                "content": (
                    "Generate an image of a cozy bookstore "
                    "on a rainy evening, warm lighting, "
                    "wooden shelves and cinematic composition."
                ),
                "mode": "AUTO",
                "width": 512,
                "height": 512,
                "prompt_enhancement": True
            }
        )

        result, text_events = self.monitor_job(
            job_id
        )

        assert result["status"] == "COMPLETED"
        assert result["type"] == "IMAGE"

        # Image generation must not stream internal prompts
        assert text_events == 0

        message = self.get_message(
            result["output_message_id"]
        )

        assert message["type"] == "MIXED"
        assert len(message["images"]) > 0

        image = message["images"][0]

        image_id = image["id"]

        print("\nImage ID:", image_id)

        # Retrieve physical image
        response = self.client.get(
            f"/images/{image_id}/content"
        )

        response.raise_for_status()

        assert response.headers.get(
            "content-type",
            ""
        ).startswith("image/png")

        # Validate PNG file signature
        assert response.content.startswith(
            b"\x89PNG\r\n\x1a\n"
        )

        print("PNG content verified.")

        # Test download endpoint
        download = self.client.get(
            f"/images/{image_id}/download"
        )

        download.raise_for_status()

        assert "attachment" in download.headers.get(
            "content-disposition",
            ""
        )

        assert download.content == response.content

        print("Image download verified.")

        print("Image integration: PASSED")

    def delete_chat(self, chat_id: str):

        response = self.client.delete(
            f"/chats/{chat_id}"
        )

        response.raise_for_status()

        assert response.status_code == 204

        print("Test conversation deleted.")

    def close(self):

        self.client.close()


def main():

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--image",
        action="store_true",
        help="Also test real image generation"
    )

    parser.add_argument(
        "--cleanup",
        action="store_true",
        help="Delete the test conversation after success"
    )

    args = parser.parse_args()

    token = os.getenv("QWEN_ACCESS_TOKEN")

    if not token:

        raise RuntimeError(
            "Set the QWEN_ACCESS_TOKEN environment variable."
        )

    test = APIPipelineTest(token)

    try:

        chat_id = test.create_chat()

        test.test_chat(chat_id)

        if args.image:

            test.test_image(chat_id)

        if args.cleanup:

            test.delete_chat(chat_id)

        print()
        print("All API integration tests passed!")

    finally:

        test.close()


if __name__ == "__main__":
    main()