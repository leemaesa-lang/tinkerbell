const DEFAULT_BLOCKED_TERMS = [
  "씨발",
  "시발",
  "ㅅㅂ",
  "병신",
  "ㅂㅅ",
  "개새끼",
  "좆",
  "좃",
  "좇",
  "지랄",
  "염병",
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "cunt",
] as const;

/**
 * Normalize common bypasses (compatibility characters, whitespace, symbols,
 * punctuation, zero-width formatting) while preserving readable letters/numbers.
 */
export function normalizeModerationText(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("ko-KR")
    .normalize("NFKD")
    .replace(/[\p{P}\p{Z}\p{C}\p{S}]/gu, "");
}

const normalizedBlockedTerms = DEFAULT_BLOCKED_TERMS.map(normalizeModerationText).filter(Boolean);

export function containsBlockedTerm(value: string): boolean {
  const normalized = normalizeModerationText(value);
  if (!normalized) return false;
  return normalizedBlockedTerms.some(term => normalized.includes(term));
}

export function isAllowedUserContent(value: string): boolean {
  return !containsBlockedTerm(value);
}

export const CONTENT_POLICY_ERROR_MESSAGE = "금지어가 포함되어 있어 등록하거나 전송할 수 없습니다.";

export function assertAllowedUserContent(value: string): void {
  if (containsBlockedTerm(value)) throw new Error(CONTENT_POLICY_ERROR_MESSAGE);
}
