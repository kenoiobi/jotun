import { ApiError } from "@/lib/api";

export function getApiErrorDetails(cause: unknown): string | null {
  if (cause instanceof ApiError && cause.details) {
    return cause.details;
  }

  return null;
}

export function formatApiErrorForCopy(message: string, cause?: unknown): string {
  const parts = [`Error: ${message}`];
  const details = cause ? getApiErrorDetails(cause) : null;

  if (details) {
    parts.push(`Details:\n${details}`);
  }

  return parts.join("\n");
}
