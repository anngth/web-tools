/**
 * Cache-Control for static files, shared by the Node server and the Worker:
 * the HTML shell is never cached, Vite's hashed assets are immutable, and
 * everything else is revalidated.
 */
export function cacheControlFor(path: string): string {
  if (
    path === "/" ||
    path.endsWith("/") ||
    path.endsWith("/index.html") ||
    path.endsWith("\\index.html")
  ) {
    return "no-store";
  }
  if (/-[a-zA-Z0-9_-]{8}\.[^/\\]+$/.test(path)) {
    return "public, max-age=31536000, immutable";
  }
  return "no-cache";
}
