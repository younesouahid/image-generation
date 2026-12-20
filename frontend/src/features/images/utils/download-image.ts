import { imageApi } from "../api/image-api"

import { useAuthStore } from "@/features/auth/store/auth-store"


async function getBlob(
  result: Blob | Response
): Promise<Blob> {
  return result instanceof Blob
    ? result
    : result.blob()
}


export async function downloadImageFile(
  imageId: string
): Promise<void> {

  const sessionVersion =
    useAuthStore.getState().sessionVersion

  const result = await imageApi.downloadImage(
    imageId
  )

  const blob = await getBlob(result)


  if (
    useAuthStore.getState().sessionVersion !==
    sessionVersion
  ) {
    throw new Error(
      "The authentication session changed."
    )
  }


  const objectUrl =
    URL.createObjectURL(blob)

  const link =
    document.createElement("a")

  link.href = objectUrl

  link.download = `qwen-${imageId}.png`

  document.body.appendChild(link)

  link.click()

  link.remove()


  // Release the temporary browser URL.
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl)
  }, 1000)
}