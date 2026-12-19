import {
  authenticatedRequest,
  authenticatedFetch,
} from "@/shared/api/authenticated-client"

import type {
  GenerationJobResponse,
} from "@/shared/api/api-types"


export const jobApi = {

  getJob(
    jobId: string
  ): Promise<GenerationJobResponse> {

    return authenticatedRequest<GenerationJobResponse>(
      `/jobs/${encodeURIComponent(jobId)}`
    )
  },


  cancelJob(
    jobId: string
  ): Promise<GenerationJobResponse> {

    return authenticatedRequest<GenerationJobResponse>(
      `/jobs/${encodeURIComponent(jobId)}/cancel`,
      {
        method: "POST",
      }
    )
  },


  openEvents(
    jobId: string,
    signal?: AbortSignal
  ): Promise<Response> {

    return authenticatedFetch(
      `/jobs/${encodeURIComponent(jobId)}/events`,
      {
        method: "GET",

        headers: {
          Accept: "text/event-stream",
        },

        signal,
      }
    )
  },

}