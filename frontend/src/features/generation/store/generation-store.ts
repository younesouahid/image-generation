import { create } from "zustand"


const STORAGE_KEY = "qwen-active-jobs"


interface GenerationState {
  jobs: Record<string, string>

  submitting: Record<string, boolean>

  startSubmission: (scope: string) => boolean

  endSubmission: (scope: string) => void

  rememberJob: (
    scope: string,
    jobId: string
  ) => void

  forgetJob: (
    scope: string,
    jobId: string
  ) => boolean
}


function readJobs(): Record<string, string> {
  try {
    const stored = sessionStorage.getItem(
      STORAGE_KEY
    )

    if (!stored) return {}

    const parsed: unknown = JSON.parse(stored)

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return {}
    }

    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, string] =>
          typeof entry[1] === "string"
      )
    )

  } catch {
    return {}
  }
}


function persistJobs(
  jobs: Record<string, string>
) {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(jobs)
    )
  } catch {
    // Continue tracking jobs in memory.
  }
}


export const useGenerationStore =
  create<GenerationState>((set, get) => ({

    jobs: readJobs(),

    submitting: {},


    startSubmission: (scope) => {
      const state = get()

      if (
        state.jobs[scope] ||
        state.submitting[scope]
      ) {
        return false
      }

      set({
        submitting: {
          ...state.submitting,
          [scope]: true,
        },
      })

      return true
    },


    endSubmission: (scope) => {
      set((state) => {
        const submitting = {
          ...state.submitting,
        }

        delete submitting[scope]

        return { submitting }
      })
    },


    rememberJob: (scope, jobId) => {
      const jobs = {
        ...get().jobs,
        [scope]: jobId,
      }

      persistJobs(jobs)

      set({ jobs })
    },


    forgetJob: (scope, jobId) => {
      if (get().jobs[scope] !== jobId) {
        return false
      }

      const jobs = {
        ...get().jobs,
      }

      delete jobs[scope]

      persistJobs(jobs)

      set({ jobs })

      return true
    },

  }))