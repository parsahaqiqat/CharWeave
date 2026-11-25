export function publicOrigin() {
  const raw = process.env.CW_PUBLIC_ORIGIN ?? "http://localhost:8080";
  const url = new URL(raw);
  if (
    url.protocol !== "http:" ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.origin !== raw
  ) {
    throw new Error(
      "This development build requires a canonical loopback HTTP origin.",
    );
  }
  return url.origin;
}
