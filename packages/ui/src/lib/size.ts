/** Shared size scale for all @repo/ui components. */
export const SIZES = ["xs", "sm", "md", "lg", "xl"] as const;

export type Size = (typeof SIZES)[number];
