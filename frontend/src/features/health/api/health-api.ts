import { apiRequest } from "@/shared/api/http-client"

export interface HealthResponse {
  status: string
  database: string
  application: string
  models_directory_exists: boolean
}

export function getHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/health")
}