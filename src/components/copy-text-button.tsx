"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  text: string;
  label?: string;
  className?: string;
  size?: "sm" | "icon-xs";
  variant?: "outline" | "ghost";
};

export function CopyTextButton({
  text,
  label = "Copy",
  className,
  size = "sm",
  variant = "outline",
}: Props) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can fail outside secure contexts.
    }
  }

  if (size === "icon-xs") {
    return (
      <Button
        type="button"
        variant={variant}
        size="icon-xs"
        aria-label={copied ? "Copied" : label}
        className={className}
        onClick={handleCopy}
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant={variant}
      size="sm"
      className={cn("gap-1", className)}
      onClick={handleCopy}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {copied ? "Copied" : label}
    </Button>
  );
}
