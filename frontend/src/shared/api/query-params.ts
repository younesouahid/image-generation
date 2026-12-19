type QueryValue =
  | string
  | number
  | boolean
  | null
  | undefined


export function withQueryParams(
  path: string,
  params: Record<string, QueryValue>
): string {

  const searchParams = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {

    if (value !== undefined && value !== null) {

      searchParams.set(
        key,
        String(value)
      )
    }
  }

  const query = searchParams.toString()

  return query
    ? `${path}?${query}`
    : path
}