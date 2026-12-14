export type SafeChatTextPart = { text: string; href?: string };

const URL_PATTERN = /https:\/\/[^\s<>"'`]+/gi;
const TRAILING_PUNCTUATION = /[),.!?;:}\]]+$/u;

export function splitSafeHttpsLinks(value: string): SafeChatTextPart[] {
  const parts: SafeChatTextPart[] = [];
  let cursor = 0;

  for (const match of value.matchAll(URL_PATTERN)) {
    const rawUrl = match[0];
    const start = match.index ?? 0;
    const punctuation = rawUrl.match(TRAILING_PUNCTUATION)?.[0] ?? "";
    const candidate = punctuation ? rawUrl.slice(0, -punctuation.length) : rawUrl;

    let safe = false;
    try {
      const parsed = new URL(candidate);
      safe = parsed.protocol === "https:" && Boolean(parsed.hostname) && !parsed.username && !parsed.password;
    } catch {
      safe = false;
    }

    if (!safe || !candidate) continue;
    if (start > cursor) parts.push({ text: value.slice(cursor, start) });
    parts.push({ text: candidate, href: candidate });
    if (punctuation) parts.push({ text: punctuation });
    cursor = start + rawUrl.length;
  }

  if (cursor < value.length) parts.push({ text: value.slice(cursor) });
  return parts.length ? parts : [{ text: value }];
}
