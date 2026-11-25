import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import {
  admin,
  client,
  enrollTestAdmin,
  expectStatus,
  identifier,
  testPassword,
} from "./fixture.mjs";

import { authenticatorCode } from "./totp.mjs";

test("the account lifecycle preserves scoped grants and rejects revoked sessions", async () => {
  enrollTestAdmin();
  const owner = client();
  const reader = client();
  const anonymous = client();
  const login = (who, credentials) =>
    who.request("/auth/login", { method: "POST", body: credentials });
  expectStatus(await login(owner, admin), 200);
  const id = identifier();
  const password = testPassword();
  const credentials = { username: `lifecycle-${id}`, password };
  const request = {
    ...credentials,
    displayName: "Awaiting Account",
    email: `account-${id}@example.test`,
    activate: false,
  };
  let user = expectStatus(
    await owner.request("/admin/users", { method: "POST", body: request }),
    201,
  );
  const accountPath = `/admin/users/${user.id}`;
  const access = (who = owner) => who.request(`${accountPath}/access`);
  const revise = (body, revision = user.revision, who = owner) =>
    who.request(accountPath, {
      method: "PATCH",
      headers: { "if-match": `"${revision}"` },
      body,
    });
  const action = (
    operation,
    body = { reason: "Lifecycle integration test" },
    revision = user.revision,
  ) =>
    owner.request(`${accountPath}/${operation}`, {
      method: "POST",
      headers: { "if-match": `"${revision}"` },
      body,
    });
  assert.equal(user.state, "provisioned");
  expectStatus(await login(reader, credentials), 401);
  expectStatus(await anonymous.request(accountPath), 401);
  expectStatus(await revise({ state: "active" }), 400);
  expectStatus(
    await owner.request(accountPath, {
      method: "PATCH",
      body: { displayName: "Missing revision" },
    }),
    428,
  );
  const previousRevision = user.revision;
  const edits = await Promise.all([
    revise({ displayName: "First edit" }),
    revise({ displayName: "Second edit" }),
  ]);
  assert.deepEqual(
    edits.map((result) => result.response.status).sort(),
    [200, 412],
  );
  user = expectStatus(await owner.request(accountPath), 200);
  assert.equal(user.revision, previousRevision + 1);
  user = expectStatus(await revise({ displayName: "Lifecycle Reader" }), 200);

  const workspace = expectStatus(
    await owner.request("/workspaces", {
      method: "POST",
      body: { name: "Lifecycle workspace", slug: `life-${id}` },
    }),
    201,
  );
  const projects = `/workspaces/${workspace.id}/projects`;
  const project = expectStatus(
    await owner.request(projects, {
      method: "POST",
      body: { name: "Shared project", key: `S${id}` },
    }),
    201,
  );
  const privateProject = expectStatus(
    await owner.request(projects, {
      method: "POST",
      body: { name: "Private project", key: `L${id}` },
    }),
    201,
  );
  const projectPath = `/projects/${project.id}`;
  expectStatus(
    await owner.request(`/workspaces/${workspace.id}/members`, {
      method: "POST",
      body: { username: user.username },
    }),
    201,
  );
  const setRole = (who, username, role) =>
    who.request(`${projectPath}/members`, {
      method: "POST",
      body: { username, role },
    });
  expectStatus(await setRole(owner, user.username, "viewer"), 201);
  const pendingAccess = expectStatus(await access(), 200);
  assert.equal(pendingAccess.state, "provisioned");
  assert.deepEqual(
    pendingAccess.projectGrants.map((grant) => grant.id),
    [project.id],
  );

  user = expectStatus(await action("activate"), 200);
  assert.equal(user.state, "active");
  expectStatus(await action("activate"), 409);
  assert.ok(
    expectStatus(await login(reader, credentials), 200).user.mustChangePassword,
  );
  expectStatus(await reader.request(projectPath), 403);
  const permanent = testPassword();
  expectStatus(
    await reader.request("/auth/password/change", {
      method: "POST",
      body: { currentPassword: password, newPassword: permanent },
    }),
    200,
  );
  expectStatus(await access(reader), 403);
  expectStatus(
    await revise({ displayName: "Unauthorized edit" }, user.revision, reader),
    403,
  );
  assert.equal(
    expectStatus(await reader.request(projectPath), 200).role,
    "viewer",
  );
  expectStatus(await reader.request(`/projects/${privateProject.id}`), 404);
  const issue = { title: "Permissions fixture" };
  const createIssue = (who) =>
    who.request(`${projectPath}/issues`, {
      method: "POST",
      headers: { "idempotency-key": randomUUID() },
      body: issue,
    });
  expectStatus(await createIssue(reader), 403);
  expectStatus(await setRole(reader, user.username, "admin"), 403);
  expectStatus(await setRole(owner, user.username, "contributor"), 201);
  const created = expectStatus(await createIssue(reader), 201);
  expectStatus(await setRole(owner, user.username, "admin"), 201);
  // The installation role does not imply a project grant. A second project administrator must be available before suspension.
  expectStatus(await setRole(reader, admin.username, "viewer"), 201);
  user = expectStatus(await owner.request(accountPath), 200);
  expectStatus(await action("suspend"), 409);
  assert.deepEqual(expectStatus(await access(), 200).projectGrants, []);
  expectStatus(await setRole(reader, admin.username, "admin"), 201);
  expectStatus(await setRole(owner, user.username, "contributor"), 201);

  const revoked = reader.cookie();
  user = expectStatus(await action("suspend"), 200);
  assert.equal(user.state, "suspended");
  expectStatus(await reader.request("/auth/me"), 401);
  expectStatus(await reader.request(`/issues/${created.id}`), 401);
  expectStatus(await createIssue(reader), 401);
  expectStatus(
    await login(reader, { username: user.username, password: permanent }),
    401,
  );
  assert.deepEqual(
    expectStatus(await access(), 200).projectGrants.map((grant) => grant.id),
    [project.id],
  );
  user = expectStatus(await action("reactivate"), 200);
  expectStatus(
    await anonymous.request("/auth/me", { headers: { cookie: revoked } }),
    401,
  );
  expectStatus(
    await login(reader, { username: user.username, password: permanent }),
    200,
  );
  expectStatus(await reader.request(`/issues/${created.id}`), 200);

  const enrollment = expectStatus(
    await reader.request("/auth/mfa/enroll", {
      method: "POST",
      body: { password: permanent },
    }),
    200,
  );
  expectStatus(
    await reader.request("/auth/mfa/verify", {
      method: "POST",
      body: { code: authenticatorCode(enrollment.secret) },
    }),
    200,
  );
  user = expectStatus(await owner.request(accountPath), 200);
  assert.equal(user.mfaEnabled, true);
  assert.deepEqual(
    expectStatus(
      await owner.request(`/admin/users?q=${credentials.username}`),
      200,
    ).map((account) => account.id),
    [user.id],
  );
  user = expectStatus(await action("reset-mfa"), 200);
  assert.equal(user.mfaEnabled, false);
  expectStatus(await reader.request("/auth/me"), 401);
  expectStatus(
    await login(reader, { username: user.username, password: permanent }),
    200,
  );

  const temporary = testPassword();
  user = expectStatus(
    await action("reset-password", {
      reason: "Lost local credential",
      password: temporary,
    }),
    200,
  );
  expectStatus(await reader.request("/auth/me"), 401);
  expectStatus(
    await login(reader, { username: user.username, password: permanent }),
    401,
  );
  assert.ok(
    expectStatus(
      await login(reader, { username: user.username, password: temporary }),
      200,
    ).user.mustChangePassword,
  );
  expectStatus(await reader.request(projectPath), 403);
  user = expectStatus(await action("revoke-sessions"), 200);
  expectStatus(await reader.request("/auth/me"), 401);

  user = expectStatus(await action("suspend"), 200);
  user = expectStatus(await action("archive"), 200);
  assert.equal(user.state, "archived");
  expectStatus(await action("reactivate"), 409);
  expectStatus(await revise({ displayName: "Archived edit" }), 409);
  const adminUser = expectStatus(await owner.request("/admin/users"), 200).find(
    (entry) => entry.isAdmin,
  );
  expectStatus(
    await owner.request(`/admin/users/${adminUser.id}/suspend`, {
      method: "POST",
      headers: { "if-match": `"${adminUser.revision}"` },
      body: { reason: "Protect last active administrator" },
    }),
    403,
  );
  const audit = expectStatus(await owner.request("/admin/audit"), 200);
  assert.ok(
    audit.some(
      (event) =>
        event.action === "account.reset_password" &&
        event.reason === "Lost local credential",
    ),
  );
  assert.ok(audit.some((event) => event.action === "account.archive"));
});
