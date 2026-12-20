export const proxyClientKey = (
  trustProxy: boolean,
  cfConnectingIp: string | undefined,
  remoteAddress: string | undefined,
): string => {
  if (trustProxy) {
    const forwarded = cfConnectingIp?.trim();
    if (forwarded) return forwarded;
  }
  return remoteAddress ?? "unknown";
};
