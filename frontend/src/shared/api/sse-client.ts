export interface SSEEvent {
  event: string
  data: string
}

export type SSEHandler = (
  event: SSEEvent
) => void | boolean | Promise<void | boolean>

export async function readSSEStream(
  response: Response,
  onEvent: SSEHandler
): Promise<void> {
  if (!response.ok) {
    throw new Error(
      `SSE connection failed: ${response.status}`
    )
  }

  if (!response.body) {
    throw new Error("Response stream is unavailable.")
  }

  const contentType =
    response.headers.get("content-type") ?? ""

  if (!contentType.includes("text/event-stream")) {
    throw new Error("Invalid SSE content type.")
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder("utf-8")

  let buffer = ""
  let eventName = "message"
  let dataLines: string[] = []

  async function processLine(
    line: string
  ): Promise<boolean> {
    // Support CRLF line endings.
    if (line.endsWith("\r")) {
      line = line.slice(0, -1)
    }

    // An empty line marks the end of an event.
    if (line === "") {
      const event: SSEEvent = {
        event: eventName || "message",
        data: dataLines.join("\n"),
      }

      const hasData = dataLines.length > 0

      eventName = "message"
      dataLines = []

      if (hasData) {
        const result = await onEvent(event)

        return result !== false
      }

      return true
    }

    // Ignore SSE comments and heartbeat messages.
    if (line.startsWith(":")) {
      return true
    }

    const separator = line.indexOf(":")

    const field =
      separator === -1
        ? line
        : line.slice(0, separator)

    let value =
      separator === -1
        ? ""
        : line.slice(separator + 1)

    if (value.startsWith(" ")) {
      value = value.slice(1)
    }

    switch (field) {
      case "event":
        eventName = value
        break

      case "data":
        dataLines.push(value)
        break
    }

    return true
  }

  async function processBuffer(): Promise<boolean> {
    let index: number

    while ((index = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, index)

      buffer = buffer.slice(index + 1)

      const shouldContinue = await processLine(line)

      if (!shouldContinue) {
        return false
      }
    }

    return true
  }

  try {
    while (true) {
      const { value, done } = await reader.read()

      if (done) {
        buffer += decoder.decode()

        await processBuffer()

        break
      }

      buffer += decoder.decode(value, {
        stream: true,
      })

      const shouldContinue = await processBuffer()

      if (!shouldContinue) {
        break
      }
    }
  } finally {
    try {
      await reader.cancel()
    } catch {
      // The connection may already be closed.
    }

    reader.releaseLock()
  }
}