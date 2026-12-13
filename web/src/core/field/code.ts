/// The ASCII digits kept from `text` for a `code` field of `len` boxes, at most `len` (at least one).
export function codeDigits(text: string, len: number): string {
  return text.replace(/[^0-9]/g, "").slice(0, Math.max(1, len));
}
