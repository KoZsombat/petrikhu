export const escapeLikePattern = (value: string): string =>
  value.replace(/[\\%_]/g, "\\$&");

export const containsLikePattern = (value: string): string =>
  `%${escapeLikePattern(value)}%`;
