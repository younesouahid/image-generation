interface PasswordStrengthProps {
  password: string
}

function calculateStrength(password: string): number {
  if (password.length < 8) {
    return 0
  }

  let score = 1

  if (password.length >= 12) {
    score++
  }

  if (
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password)
  ) {
    score++
  }

  if (
    /[0-9]/.test(password) &&
    /[^a-zA-Z0-9]/.test(password)
  ) {
    score++
  }

  return Math.min(score, 4)
}

const levels = [
  {
    label: "Too short",
    color: "bg-red-500",
    textColor: "text-red-500",
  },
  {
    label: "Weak",
    color: "bg-red-500",
    textColor: "text-red-500",
  },
  {
    label: "Fair",
    color: "bg-amber-500",
    textColor: "text-amber-500",
  },
  {
    label: "Good",
    color: "bg-violet-500",
    textColor: "text-violet-500",
  },
  {
    label: "Strong",
    color: "bg-green-500",
    textColor: "text-green-500",
  },
]

export function PasswordStrength({
  password,
}: PasswordStrengthProps) {
  const strength = calculateStrength(password)

  const level = levels[strength]!

  return (
    <div className="space-y-2">
      {/* Strength progress bars */}
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={`h-1.5 flex-1 rounded-full
                        transition-colors duration-300
                        ${
                          strength >= segment
                            ? level.color
                            : "bg-muted"
                        }`}
          />
        ))}
      </div>

      {/* Strength label */}
      <div
        className="flex items-center justify-between"
        aria-live="polite"
      >
        <span className="text-xs text-muted-foreground">
          At least 8 characters
        </span>

        {password.length > 0 && (
          <span
            className={`text-xs font-medium
                        ${level.textColor}`}
          >
            {level.label}
          </span>
        )}
      </div>
    </div>
  )
}