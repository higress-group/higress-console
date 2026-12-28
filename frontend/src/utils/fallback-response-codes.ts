export const FALLBACK_RESPONSE_CODE_CLASSES = ['4xx', '5xx'];

const CATEGORY_CODE_PATTERN = /^[45][Xx][Xx]$/;
const EXACT_CODE_PATTERN = /^[45][0-9]{2}$/;

export const normalizeFallbackResponseCode = (raw: string | null | undefined): string => {
  const trimmed = (raw ?? '').trim();
  return CATEGORY_CODE_PATTERN.test(trimmed) ? trimmed.toLowerCase() : trimmed;
};

export const isValidFallbackResponseCode = (raw: string): boolean => {
  const normalized = normalizeFallbackResponseCode(raw);
  return FALLBACK_RESPONSE_CODE_CLASSES.includes(normalized) || EXACT_CODE_PATTERN.test(normalized);
};

export const normalizeFallbackResponseCodes = (raw: string[]): string[] => {
  const seen = new Set<string>();
  return raw.map(normalizeFallbackResponseCode).filter(code => {
    if (seen.has(code)) {
      return false;
    }
    seen.add(code);
    return true;
  });
};
