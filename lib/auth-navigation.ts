/** Resolve only same-origin paths; reject protocol-relative and backslash URLs. */
export function safeNextPath(next: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || /[\\\u0000-\u0020\u007f]/.test(next)) return "/account";
  const url = new URL(next, "https://bon-voyage.invalid");
  if (url.origin !== "https://bon-voyage.invalid" || /^\/login\/?$/.test(url.pathname)) return "/account";
  return `${url.pathname}${url.search}${url.hash}`;
}
