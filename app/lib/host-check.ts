const TUNNEL_HOST_REGEX =
  /\.(lhr\.life|localhost\.run|trycloudflare\.com|ngrok-free\.app|ngrok\.io|loca\.lt|pinggy\.link|pinggy\.online|pinggy\.io|serveo\.net|serveousercontent\.com)$/i;

/**
 * Returns true if hostname is loopback, private LAN IPv4, or an active temporary dev tunnel host.
 */
export function isAllowedLocalOrTunnelHost(hostname: string): boolean {
  if (["localhost", "127.0.0.1", "0.0.0.0", "[::1]"].includes(hostname)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  const m172 = hostname.match(/^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/);
  if (m172) {
    const second = Number(m172[1]);
    return second >= 16 && second <= 31;
  }
  return TUNNEL_HOST_REGEX.test(hostname);
}
