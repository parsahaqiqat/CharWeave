export class RequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    csrf?: string;
    headers?: Record<string, string>;
  } = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body !== undefined)
    headers.set("Content-Type", "application/json");
  if (options.csrf) headers.set("X-CSRF-Token", options.csrf);
  let response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method: options.method,
      headers,
      credentials: "same-origin",
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new Error(
      "CharWeave is unreachable. Check your connection and try again.",
    );
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    if (path !== "/auth/me" && result?.error?.code === "UNAUTHENTICATED") {
      window.dispatchEvent(new Event("charweave:session-revoked"));
    }
    throw new RequestError(
      response.status,
      result?.error?.code ?? "UNKNOWN",
      result?.error?.message ?? "The request could not be completed.",
    );
  }
  return result.data as T;
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";
export const sessionKey = ["session"] as const;
