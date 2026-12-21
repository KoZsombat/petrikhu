type ErrorCandidate = {
  code?: unknown;
  cause?: unknown;
};

const errorCode = (error: unknown): string | null => {
  let current: unknown = error;
  for (let depth = 0; depth < 4; depth += 1) {
    if (current === null || typeof current !== "object") return null;
    const candidate = current as ErrorCandidate;
    if (typeof candidate.code === "string" && candidate.code.length > 0) {
      return candidate.code;
    }
    current = candidate.cause;
  }
  return null;
};

export type DbErrorStatus = 400 | 409;

export const dbErrorStatus = (error: unknown): DbErrorStatus | null => {
  const code = errorCode(error);
  if (code === "23505") return 409;
  if (code === "23503") return 400;
  return null;
};
