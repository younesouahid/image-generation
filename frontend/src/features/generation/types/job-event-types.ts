import type {
  JobStatus,
  JobType,
} from "@/shared/api/api-types"

export interface JobStatusEvent {
  job_id: string
  status: JobStatus
  type: JobType | null
  output_message_id: string | null
  error_message: string | null
  started_at: string | null
  completed_at: string | null
}

export interface JobTextEvent {
  job_id: string
  text: string
}

export interface JobStreamErrorEvent {
  detail?: string
  message?: string
}

export interface JobStreamHandlers {
  onStatus?: (event: JobStatusEvent) => void
  onText?: (event: JobTextEvent) => void
  onError?: (error: Error) => void
  onComplete?: (event: JobStatusEvent) => void
}

export const TERMINAL_JOB_STATUSES: readonly JobStatus[] = [
  "COMPLETED",
  "FAILED",
  "CANCELLED",
]

export function isTerminalJobStatus(
  status: JobStatus
): boolean {
  return TERMINAL_JOB_STATUSES.includes(status)
}