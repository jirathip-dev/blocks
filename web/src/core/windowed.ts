const VIRTUAL_THRESHOLD = 200;

/// Whether `n` rows draw windowed: `virtualize` when set, else past `VIRTUAL_THRESHOLD`.
export const windowed = (virtualize: boolean | null | undefined, n: number): boolean => virtualize ?? n > VIRTUAL_THRESHOLD;
