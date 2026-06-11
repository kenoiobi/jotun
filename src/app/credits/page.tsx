import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { JotunMark } from "@/components/JotunMark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_NAME } from "@/lib/brand";
import { getCreditsText, parseCreditsLines } from "@/lib/credits";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: `Credits — ${APP_NAME}`,
};

export default function CreditsPage() {
  const lines = parseCreditsLines(getCreditsText());

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-border/60 bg-card/55 px-4 shadow-sm backdrop-blur-xl supports-[backdrop-filter]:bg-card/45 sm:px-6 dark:border-sky-950/40 dark:bg-card/45">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 text-foreground transition-opacity hover:opacity-80"
        >
          <JotunMark className="size-8 shrink-0" />
          <span className="font-heading text-sm font-semibold tracking-[0.14em] uppercase">
            {APP_NAME}
          </span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 flex-col items-center p-4 sm:p-8">
        <div className="w-full max-w-lg">
          <Link
            href="/"
            className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back
          </Link>

          <Card className="w-full">
          <CardHeader>
            <CardTitle>Credits</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1 text-sm leading-relaxed text-muted-foreground">
              {lines.map((segments, index) => {
                if (segments.length === 0) return <div key={index} className="h-3" />;

                return (
                  <p key={index} className="whitespace-pre-wrap">
                    {segments.map((segment, segmentIndex) =>
                      segment.type === "text" ? (
                        <span key={segmentIndex}>{segment.value}</span>
                      ) : (
                        <a
                          key={segmentIndex}
                          href={segment.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="break-all text-primary underline-offset-2 hover:underline"
                        >
                          {segment.value}
                        </a>
                      )
                    )}
                  </p>
                );
              })}
            </div>
          </CardContent>
        </Card>
        </div>
      </main>
    </div>
  );
}
