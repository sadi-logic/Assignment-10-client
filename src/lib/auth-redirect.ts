/**
 * Only allow same-origin, relative redirect targets after authentication.
 * Rejects protocol-relative URLs, absolute URLs and auth pages (loop guard).
 */
export function safeNextPath(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed.startsWith("/")) return null;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return null;
  if (trimmed.includes("://") || trimmed.includes("\\")) return null;

  const pathname = trimmed.split(/[?#]/)[0] ?? "";
  if (pathname === "/login" || pathname === "/register") return null;
  if (pathname.startsWith("/login/") || pathname.startsWith("/register/")) return null;

  return trimmed;
}
