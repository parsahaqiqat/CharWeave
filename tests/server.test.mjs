import assert from "node:assert/strict";
import { test } from "node:test";
import {
  admin,
  client,
  enrollTestAdmin,
  expectStatus,
  origin,
} from "./fixture.mjs";
import { authenticatorCode } from "./totp.mjs";

test("HTTPS enforces administrator MFA and rejects reuse of authenticator and recovery codes", async () => {
  assert.match(origin, /^https:\/\/localhost:\d+$/);
  const redirected = await fetch(process.env.CW_TEST_HTTP_ORIGIN, {
    redirect: "manual",
  });
  assert.equal(redirected.headers.get("location"), `${origin}/`);
  assert.equal(redirected.status, 308);
  enrollTestAdmin();
  const owner = client();
  const other = client();
  const passwordOnly = await owner.request("/auth/login", {
    method: "POST",
    body: admin,
  });
  const limited = expectStatus(passwordOnly, 200);
  assert.equal(limited.mfaEnrollmentRequired, true);
  assert.equal(limited.mfaEnabled, false);
  assert.match(
    passwordOnly.response.headers.get("set-cookie"),
    /^__Host-cw_session=/,
  );
  assert.match(passwordOnly.response.headers.get("set-cookie"), /; Secure/);
  assert.match(
    passwordOnly.response.headers.get("strict-transport-security"),
    /max-age=/,
  );
  expectStatus(await owner.request("/admin/users"), 403);
  expectStatus(await owner.request("/workspaces"), 403);
  expectStatus(
    await owner.request("/auth/mfa/enroll", {
      method: "POST",
      body: { password: admin.password },
      withCsrf: false,
    }),
    403,
  );
  const enrollment = expectStatus(
    await owner.request("/auth/mfa/enroll", {
      method: "POST",
      body: { password: admin.password },
    }),
    200,
  );
  assert.match(enrollment.secret, /^[A-Z2-7]{32}$/);
  const code = authenticatorCode(enrollment.secret);
  const confirmed = expectStatus(
    await owner.request("/auth/mfa/verify", { method: "POST", body: { code } }),
    200,
  );
  assert.equal(confirmed.session.mfaEnabled, true);
  assert.equal(confirmed.session.mfaEnrollmentRequired, false);
  assert.equal(new Set(confirmed.recoveryCodes).size, 10);
  expectStatus(await owner.request("/admin/users"), 200);
  assert.equal(
    (await other.request("/auth/login", { method: "POST", body: admin })).error
      ?.code,
    "MFA_REQUIRED",
  );
  expectStatus(
    await other.request("/auth/login", {
      method: "POST",
      body: { ...admin, code },
    }),
    401,
  );
  const next = authenticatorCode(enrollment.secret, 1);
  expectStatus(
    await other.request("/auth/login", {
      method: "POST",
      body: { ...admin, code: next },
    }),
    200,
  );
  const codeOnce = confirmed.recoveryCodes[0];
  expectStatus(
    await other.request("/auth/login", {
      method: "POST",
      body: { ...admin, code: codeOnce },
    }),
    200,
  );
  expectStatus(
    await other.request("/auth/login", {
      method: "POST",
      body: { ...admin, code: codeOnce },
    }),
    401,
  );
});
