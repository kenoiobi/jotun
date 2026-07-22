"use client";

import { ChevronDown, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CopyTextButton } from "@/components/copy-text-button";
import { Button } from "@/components/ui/button";
import { formatApiErrorForCopy, getApiErrorDetails } from "@/lib/api-error";
import { cn } from "@/lib/utils";

const TOAST_TIMEOUT_MS = 60_000;

type ErrorToastItem = {
  id: string;
  message: string;
  cause?: unknown;
};

type ErrorToastContextValue = {
  showError: (message: string, cause?: unknown) => void;
};

const ErrorToastContext = createContext<ErrorToastContextValue | null>(null);

function ErrorToastCard({
  toast,
  onDismiss,
}: {
  toast: ErrorToastItem;
  onDismiss: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const details = toast.cause ? getApiErrorDetails(toast.cause) : null;
  const copyText = formatApiErrorForCopy(toast.message, toast.cause);

  return (
    <div
      role="alert"
      className={cn(
        "flex w-full max-w-sm flex-col gap-2 rounded-lg border border-destructive/30 bg-card/75 p-3 shadow-lg backdrop-blur-md",
        expanded && details && "max-h-[min(70vh,calc(100vh-6rem))]"
      )}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm leading-snug text-destructive">{toast.message}</p>
          <div className="flex flex-wrap items-center gap-2">
            <CopyTextButton text={copyText} label="Copy error" />
            {details && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1"
                onClick={() => setExpanded((value) => !value)}
              >
                <ChevronDown className={cn("size-3.5 transition-transform", expanded && "rotate-180")} />
                {expanded ? "Hide" : "Details"}
              </Button>
            )}
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Dismiss error"
          className="shrink-0 text-muted-foreground hover:text-foreground"
          onClick={() => onDismiss(toast.id)}
        >
          <X />
        </Button>
      </div>

      {expanded && details && (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain border-t border-border/60 pt-2">
          <pre className="max-h-48 overflow-y-auto overscroll-y-contain rounded-md border border-border/60 bg-muted/30 p-2 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-all">
            {details}
          </pre>
        </div>
      )}
    </div>
  );
}

function ErrorToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ErrorToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed right-4 bottom-20 z-50 flex w-full max-w-sm flex-col gap-2">
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <ErrorToastCard toast={toast} onDismiss={onDismiss} />
        </div>
      ))}
    </div>
  );
}

export function ErrorToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ErrorToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const showError = useCallback(
    (message: string, cause?: unknown) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, message, cause }]);

      const timer = setTimeout(() => dismiss(id), TOAST_TIMEOUT_MS);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ErrorToastContext.Provider value={{ showError }}>
      {children}
      <ErrorToastViewport toasts={toasts} onDismiss={dismiss} />
    </ErrorToastContext.Provider>
  );
}

export function useErrorToast() {
  const context = useContext(ErrorToastContext);
  if (!context) {
    throw new Error("useErrorToast must be used within ErrorToastProvider");
  }
  return context;
}
