/**
 * Build the public app origin for Stripe return URLs.
 * Always prefer the request host so live never redirects to localhost
 * when NEXT_PUBLIC_APP_URL is still set to http://localhost:3000.
 */
export function resolveAppUrl(req: Request): string {
  const forwardedHost = req.headers.get("x-forwarded-host");
  const host = (forwardedHost || req.headers.get("host") || "")
    .split(",")[0]
    .trim();

  const forwardedProto = req.headers.get("x-forwarded-proto");
  const proto = (
    forwardedProto ||
    (host.includes("localhost") || host.startsWith("127.") ? "http" : "https")
  )
    .split(",")[0]
    .trim();

  if (host) {
    return `${proto}://${host}`;
  }

  const env = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (env) return env;
  return "http://localhost:3000";
}
