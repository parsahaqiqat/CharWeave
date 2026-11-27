import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";

export const origin = process.env.CW_TEST_ORIGIN;
const project = process.env.CW_TEST_COMPOSE_PROJECT;
const password = process.env.CW_TEST_ADMIN_PASSWORD;
export const admin = { username: "test-admin", password };

export const identifier = () => randomBytes(4).toString("hex");
export const testPassword = () => randomBytes(24).toString("base64url");

export function enrollTestAdmin() {
  assert.match(
    origin ?? "",
    /^https?:\/\/localhost:\d+$/,
    "Set CW_TEST_ORIGIN to a disposable Compose stack.",
  );
  assert.match(
    project ?? "",
    /^charweave-(test|ci|foundation)(-[a-z0-9-]+)?$/,
    "Set a disposable CW_TEST_COMPOSE_PROJECT.",
  );
  assert.ok(
    password && password.length >= 12,
    "Set CW_TEST_ADMIN_PASSWORD to a generated test password.",
  );
  const result = spawnSync(
    "docker",
    [
      "compose",
      "-p",
      project,
      "exec",
      "-T",
      "api",
      "charweave",
      "admin",
      "create",
      "--username",
      admin.username,
      "--email",
      "test-admin@example.test",
      "--password-stdin",
    ],
    {
      input: `${password}\n`,
      encoding: "utf8",
      timeout: 10000,
    },
  );
  assert.ok(
    result.status === 0 ||
      (result.status === 3 && /already exists/.test(result.stderr)),
    result.stderr || result.error?.message,
  );
}

export function client() {
  let cookie;
  let csrf;
  function setCsrf(value) {
    csrf = value;
  }
  async function request(
    path,
    {
      method = "GET",
      body,
      headers = {},
      withCsrf = true,
      requestOrigin = origin,
    } = {},
  ) {
    const response = await fetch(`${origin}/api/v1${path}`, {
      method,
      headers: {
        ...(cookie ? { cookie } : {}),
        ...(!["GET", "HEAD"].includes(method) ? { origin: requestOrigin } : {}),
        ...(withCsrf && csrf ? { "x-csrf-token": csrf } : {}),
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(12000),
    });
    const newCookie = response.headers.get("set-cookie");
    if (newCookie) cookie = newCookie.split(";", 1)[0];
    const payload = await response.json();
    const updatedCsrf =
      payload.data?.csrfToken ?? payload.data?.session?.csrfToken;
    if (updatedCsrf) setCsrf(updatedCsrf);
    return { response, ...payload };
  }
  return { request, cookie: () => cookie };
}

export function expectStatus(result, status) {
  assert.equal(
    result.response.status,
    status,
    JSON.stringify(result.error ?? result.data),
  );
  return result.data;
}
