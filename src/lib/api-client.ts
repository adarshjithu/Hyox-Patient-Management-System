import axios from "axios";

export const apiClient = axios.create({
  headers: {
    "Content-Type": "application/json",
  },
});

export interface ApiErrorInfo {
  message: string;
  details?: Record<string, string[]>;
  status?: number;
}

export function extractApiError(
  err: unknown,
  fallback = "Unable to connect to the server. Please try again."
): ApiErrorInfo {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | {
          error?: string;
          message?: string;
          database?: { message?: string };
          details?: Record<string, string[]>;
        }
      | undefined;

    return {
      message:
        data?.error ||
        data?.database?.message ||
        data?.message ||
        err.message ||
        fallback,
      details: data?.details,
      status: err.response?.status,
    };
  }

  if (err instanceof Error) {
    return { message: err.message || fallback };
  }

  return { message: fallback };
}
