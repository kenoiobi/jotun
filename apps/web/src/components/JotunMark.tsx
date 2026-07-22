import { cn } from "@/lib/utils";

type Props = {
  className?: string;
};

/** Three frost peaks + a rune spine — Jötunheim in 24×24. */
export function JotunMark({ className }: Props) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id="jotun-frost" x1="4" y1="28" x2="28" y2="4">
          <stop offset="0%" stopColor="oklch(0.62 0.1 235)" />
          <stop offset="55%" stopColor="oklch(0.82 0.11 210)" />
          <stop offset="100%" stopColor="oklch(0.94 0.06 200)" />
        </linearGradient>
        <linearGradient id="jotun-shadow" x1="16" y1="8" x2="16" y2="30">
          <stop offset="0%" stopColor="oklch(0.35 0.04 250 / 0)" />
          <stop offset="100%" stopColor="oklch(0.25 0.05 250 / 0.55)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" className="fill-primary/15 dark:fill-primary/20" />
      <path
        d="M6 24 L11 12 L16 20 L21 9 L26 24 Z"
        fill="url(#jotun-frost)"
        stroke="oklch(0.88 0.08 205 / 0.65)"
        strokeWidth="0.75"
        strokeLinejoin="round"
      />
      <path
        d="M6 24 L11 12 L16 20 L21 9 L26 24 Z"
        fill="url(#jotun-shadow)"
      />
      <path
        d="M16 11 v11 M13 14 h6 M13 18 h6"
        stroke="oklch(0.2 0.03 250 / 0.45)"
        strokeWidth="1.1"
        strokeLinecap="round"
        className="dark:stroke-white/35"
      />
      <circle cx="16" cy="8.5" r="1.1" fill="oklch(0.95 0.04 200)" className="opacity-90" />
    </svg>
  );
}
