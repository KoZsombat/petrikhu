const decodePath = (pathname: string): string => {
  let current = pathname;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      return current;
    }
    if (next === current) return current;
    current = next;
  }
  return current;
};

export const isSignUpRequest = (requestUrl: string): boolean => {
  let pathname: string;
  try {
    pathname = new URL(requestUrl).pathname;
  } catch {
    return false;
  }

  const normalized = decodePath(pathname)
    .replace(/\\/g, "/")
    .replace(/\/+/g, "/")
    .replace(/\/+$/, "")
    .toLowerCase();
  const parts = normalized.split("/").filter(Boolean);

  return (
    parts[0] === "api" &&
    parts[1] === "auth" &&
    parts.slice(2).some((part) => part === "sign-up" || part.startsWith("sign-up/"))
  );
};
