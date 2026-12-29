const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const referencesMedia = (
  value: string | null | undefined,
  mediaId: string,
): boolean => {
  if (!value || !mediaId) return false;
  const pattern = new RegExp(
    `(?:\\/api)?\\/media\\/${escapeRegExp(mediaId)}(?![A-Za-z0-9._%\\-/])`,
  );
  return pattern.test(value);
};
