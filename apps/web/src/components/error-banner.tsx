"use client";

import { getApiErrorDetails } from "@/lib/api-error";

type Props = {
  message: string;
  error?: unknown;
};

export function ErrorBanner({ message, error }: Props) {
  const details = error ? getApiErrorDetails(error) : null;

  return (
    <div className="mt-2 space-y-2">
      <p className="text-sm text-destructive">{message}</p>
      {details && (
        <pre className="max-h-32 overflow-y-auto rounded-md border border-border/60 bg-muted/30 p-2 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-all text-muted-foreground">
          {details}
        </pre>
      )}
    </div>
  );
}
