export function getValidAvatarUrl(
  value: string | null | undefined
): string | null {
  if (!value?.trim()) {
    return null
  }

  const normalized = value.trim()

  if (normalized.length > 500) {
    return null
  }

  try {
    const url = new URL(normalized)

    if (
      url.protocol !== "https:" &&
      url.protocol !== "http:"
    ) {
      return null
    }

    if (url.username || url.password) {
      return null
    }

    return url.href
  } catch {
    return null
  }
}