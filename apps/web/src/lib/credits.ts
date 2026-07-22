import { readFileSync } from "node:fs";
import { join } from "node:path";

const URL_PATTERN = /https?:\/\/[^\s]+/g;

export function getCreditsText(): string {
  return readFileSync(join(process.cwd(), "credits.txt"), "utf8");
}

export type CreditSegment =
  | { type: "text"; value: string }
  | { type: "link"; value: string; href: string };

export function parseCreditsLines(text: string): CreditSegment[][] {
  const lines: CreditSegment[][] = [];

  for (const line of text.split("\n")) {
    const trimmed = line.trimEnd();
    if (!trimmed) {
      lines.push([]);
      continue;
    }

    const segments: CreditSegment[] = [];
    const matches = [...trimmed.matchAll(URL_PATTERN)];

    if (matches.length === 0) {
      lines.push([{ type: "text", value: trimmed }]);
      continue;
    }

    let cursor = 0;
    for (const match of matches) {
      const index = match.index ?? 0;
      const before = trimmed.slice(cursor, index);
      if (before) segments.push({ type: "text", value: before });
      segments.push({ type: "link", value: match[0], href: match[0] });
      cursor = index + match[0].length;
    }

    const after = trimmed.slice(cursor);
    if (after) segments.push({ type: "text", value: after });
    lines.push(segments);
  }

  return lines;
}
