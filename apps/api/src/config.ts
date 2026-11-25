export function publicOrigin() {
  const raw = process.env.CW_PUBLIC_ORIGIN ?? "http://localhost:8080";
  const url = new URL(raw);
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const secure = process.env.CW_DEPLOYMENT_PROFILE === "server";
  if (
    !["local", "server"].includes(
      process.env.CW_DEPLOYMENT_PROFILE ?? "local",
    ) ||
    url.origin !== raw ||
    (secure ? url.protocol !== "https:" : !loopback || url.protocol !== "http:")
  ) {
    throw new Error(
      "Configure a canonical loopback origin for local use or an HTTPS origin for the server profile.",
    );
  }
  return url.origin;
}

export const requiresAdminMfa = () =>
  process.env.CW_DEPLOYMENT_PROFILE === "server";
