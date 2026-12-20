import { useState } from "react"

import type { UserResponse } from
  "@/shared/api/api-types"

import { getValidAvatarUrl } from
  "../utils/avatar-url"

interface UserAvatarProps {
  user:
    | Pick<UserResponse, "username" | "avatar_url">
    | null
    | undefined

  className?: string
}

function getInitials(username: string): string {
  const parts = username
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (parts.length >= 2) {
    return (
      (parts[0]?.[0] ?? "") +
      (parts.at(-1)?.[0] ?? "")
    ).toUpperCase()
  }

  return (
    parts[0]?.slice(0, 2).toUpperCase() || "U"
  )
}

export function UserAvatar({
  user,
  className = "size-10",
}: UserAvatarProps) {
  const [failedUrl, setFailedUrl] =
    useState<string | null>(null)

  const avatarUrl = getValidAvatarUrl(
    user?.avatar_url
  )

  const initials = getInitials(
    user?.username ?? "User"
  )

  const showImage =
    avatarUrl !== null &&
    avatarUrl !== failedUrl

  return (
    <div
      className={`
        flex shrink-0 items-center justify-center
        overflow-hidden rounded-full
        bg-primary/10 font-semibold text-primary
        ${className}
      `}
    >
      {showImage ? (
        <img
          key={avatarUrl}
          src={avatarUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="size-full object-cover"
          onError={() => setFailedUrl(avatarUrl)}
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  )
}