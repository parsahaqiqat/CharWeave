import { Injectable } from "@nestjs/common";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { argon2id, hash, verify } from "argon2";
import { one, rows, sql } from "@charweave/db";
import type { Executor } from "@charweave/db";
import type { Account, AuditEvent, Session, User } from "@charweave/contracts";
import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiError, conflict, forbidden, unauthorized } from "./http.js";
import { publicOrigin } from "./config.js";
import { Store } from "./store.js";

const cookie = "cw_session";
const randomToken = () => randomBytes(32).toString("base64url");
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const cookieOptions = {
  httpOnly: true,
  path: "/",
  sameSite: "strict" as const,
};
const day = 24 * 60 * 60;
const passwordOptions = {
  type: argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;
const hashPassword = (value: string) => hash(value, passwordOptions);
const userColumns = sql`u.id, u.username, u.display_name AS "displayName", u.is_admin AS "isAdmin",
  (c.temporary_until IS NOT NULL) AS "mustChangePassword"`;

export async function audit(
  db: Executor,
  action: string,
  targetId: string,
  actorId: string | null,
  requestId?: string,
) {
  await db.execute(sql`INSERT INTO audit_events (action, target_id, actor_id, source, request_id)
    VALUES (${action}, ${targetId}, ${actorId}, ${actorId ? "api" : "cli"}, ${requestId ?? null})`);
}

export function requireOrigin(request: FastifyRequest) {
  if (request.headers.origin !== publicOrigin()) throw forbidden();
}

function requireCsrf(request: FastifyRequest, csrfToken: string) {
  requireOrigin(request);
  const supplied = request.headers["x-csrf-token"];
  if (
    typeof supplied !== "string" ||
    !/^[\w-]{43}$/.test(supplied) ||
    !timingSafeEqual(Buffer.from(supplied), Buffer.from(csrfToken))
  )
    throw forbidden();
}

export function requireAdmin(user: User) {
  if (!user.isAdmin) throw forbidden();
}

export async function createAccount(
  store: Store,
  input: {
    username: string;
    email: string;
    displayName: string;
    password: string;
  },
  actor?: { id: string; requestId: string },
) {
  const passwordHash = await hashPassword(input.password);
  return store.db.transaction(async (tx) => {
    if (!actor) {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(70829, 2)`);
      const admin = await one(
        tx,
        sql`SELECT id FROM users WHERE is_admin LIMIT 1`,
      );
      if (admin)
        throw conflict("An installation administrator already exists.");
    }
    const account = await one<Account>(
      tx,
      sql`INSERT INTO users (username, email, display_name, is_admin)
      VALUES (${input.username}, ${input.email}, ${input.displayName}, ${!actor})
      ON CONFLICT (username) DO NOTHING
      RETURNING id, username, email, display_name AS "displayName", is_admin AS "isAdmin",
        ${Boolean(actor)}::boolean AS "mustChangePassword"`,
    );
    if (!account) throw conflict("That username is already in use.");
    const temporaryUntil = actor ? new Date(Date.now() + day * 1000) : null;
    await tx.execute(sql`INSERT INTO credentials (user_id, password_hash, temporary_until)
      VALUES (${account.id}, ${passwordHash}, ${temporaryUntil?.toISOString() ?? null})`);
    await audit(
      tx,
      actor ? "account.create" : "admin.enroll",
      account.id,
      actor?.id ?? null,
      actor?.requestId,
    );
    return account;
  });
}

@Injectable()
export class Accounts {
  private readonly attempts = new Map<
    string,
    { count: number; until: number }
  >();
  private hashing = 0;
  private dummyHash?: Promise<string>;

  constructor(private readonly store: Store) {}

  async setupStatus() {
    const admin = await one(
      this.store.db,
      sql`SELECT id FROM users WHERE is_admin LIMIT 1`,
    );
    return { required: !admin };
  }

  private async verifyPassword(key: string, plain: string, encoded?: string) {
    const now = Date.now();
    const limit = this.attempts.get(key);
    if (this.attempts.size >= 1000) {
      for (const [name, attempt] of this.attempts) {
        if (attempt.until <= now) this.attempts.delete(name);
      }
    }
    if (
      this.hashing >= 4 ||
      (limit && limit.until > now && limit.count >= 8) ||
      (!limit && this.attempts.size >= 1000)
    ) {
      throw new ApiError(
        "RATE_LIMITED",
        "Too many password attempts. Try again shortly.",
        429,
      );
    }
    this.attempts.set(
      key,
      limit && limit.until > now
        ? { count: limit.count + 1, until: limit.until }
        : { count: 1, until: now + 5 * 60 * 1000 },
    );
    this.hashing++;
    try {
      const candidate =
        encoded ?? (await (this.dummyHash ??= hashPassword(randomToken())));
      return (await verify(candidate, plain)) && Boolean(encoded);
    } finally {
      this.hashing--;
    }
  }

  private async newSession(db: Executor, user: User) {
    const token = randomToken();
    const csrfToken = randomToken();
    const maxAge = user.isAdmin || user.mustChangePassword ? day : day * 7;
    await db.execute(sql`INSERT INTO sessions (token_digest, user_id, csrf_token, expires_at)
      VALUES (${digest(token)}, ${user.id}, ${csrfToken}, now() + ${maxAge} * interval '1 second')`);
    return { token, session: { user, csrfToken }, maxAge };
  }

  private sendSession(
    reply: FastifyReply,
    result: { token: string; session: Session; maxAge: number },
  ) {
    reply.setCookie(cookie, result.token, {
      ...cookieOptions,
      maxAge: result.maxAge,
    });
    return result.session;
  }

  async login(username: string, plain: string, reply: FastifyReply) {
    const account = await one<User & { hash: string; expired: boolean }>(
      this.store.db,
      sql`
      SELECT ${userColumns}, c.password_hash AS hash, COALESCE(c.temporary_until <= now(), false) AS expired
      FROM users u JOIN credentials c ON c.user_id = u.id WHERE u.username = ${username}`,
    );
    const valid = await this.verifyPassword(
      `login:${username}`,
      plain,
      account?.hash,
    );
    if (!valid || !account || account.expired) {
      throw new ApiError(
        "INVALID_CREDENTIALS",
        "The username or password is invalid or expired.",
        401,
      );
    }
    const result = await this.store.db.transaction(async (tx) => {
      const credential = await one<{ hash: string }>(
        tx,
        sql`SELECT password_hash AS hash FROM credentials
        WHERE user_id = ${account.id} AND (temporary_until IS NULL OR temporary_until > now()) FOR UPDATE`,
      );
      if (credential?.hash !== account.hash) throw unauthorized();
      const { hash: _hash, expired: _expired, ...user } = account;
      return this.newSession(tx, user);
    });
    this.attempts.delete(`login:${username}`);
    return this.sendSession(reply, result);
  }

  async session(
    request: FastifyRequest,
    options: { write?: boolean; limited?: boolean } = {},
  ): Promise<Session> {
    const token = request.cookies[cookie];
    if (request.headers.authorization || !token || !/^[\w-]{43}$/.test(token))
      throw unauthorized();
    const row = await one<User & { csrfToken: string; touch: boolean }>(
      this.store.db,
      sql`
      SELECT ${userColumns}, s.csrf_token AS "csrfToken", (s.last_seen_at < now() - interval '1 minute') AS touch
      FROM sessions s JOIN users u ON s.user_id = u.id JOIN credentials c ON c.user_id = u.id
      WHERE s.token_digest = ${digest(token)}
        AND s.expires_at > now() AND (c.temporary_until IS NULL OR c.temporary_until > now())
        AND s.last_seen_at > now() - CASE WHEN u.is_admin OR c.temporary_until IS NOT NULL
          THEN interval '30 minutes' ELSE interval '8 hours' END`,
    );
    if (!row) throw unauthorized();
    if (options.write) requireCsrf(request, row.csrfToken);
    if (!options.limited && row.mustChangePassword) {
      throw new ApiError(
        "PASSWORD_CHANGE_REQUIRED",
        "Change your temporary password to continue.",
        403,
      );
    }
    if (row.touch) {
      await this.store.db.execute(
        sql`UPDATE sessions SET last_seen_at = now() WHERE token_digest = ${digest(token)}`,
      );
    }
    const { csrfToken, touch: _touch, ...user } = row;
    return { user, csrfToken };
  }

  async logout(request: FastifyRequest, reply: FastifyReply) {
    await this.session(request, { write: true, limited: true });
    const token = request.cookies[cookie]!;
    await this.store.db.execute(
      sql`DELETE FROM sessions WHERE token_digest = ${digest(token)}`,
    );
    reply.clearCookie(cookie, cookieOptions);
  }

  async changePassword(
    request: FastifyRequest,
    reply: FastifyReply,
    current: string,
    replacement: string,
  ) {
    const { user } = await this.session(request, {
      write: true,
      limited: true,
    });
    const credential = await one<{ hash: string }>(
      this.store.db,
      sql`
      SELECT password_hash AS hash FROM credentials WHERE user_id = ${user.id}`,
    );
    if (
      !(await this.verifyPassword(
        `change:${user.id}`,
        current,
        credential?.hash,
      ))
    ) {
      throw new ApiError(
        "INVALID_CREDENTIALS",
        "The current password is incorrect.",
        401,
      );
    }
    if (current === replacement)
      throw new ApiError("INVALID_INPUT", "Choose a different password.", 400);
    const replacementHash = await hashPassword(replacement);
    const result = await this.store.db.transaction(async (tx) => {
      const updated = await one(
        tx,
        sql`UPDATE credentials SET password_hash = ${replacementHash}, temporary_until = NULL
        WHERE user_id = ${user.id} AND password_hash = ${credential!.hash} RETURNING user_id`,
      );
      if (!updated) throw conflict("The credentials changed. Sign in again.");
      await tx.execute(sql`DELETE FROM sessions WHERE user_id = ${user.id}`);
      await audit(tx, "account.password_change", user.id, user.id, request.id);
      return this.newSession(tx, { ...user, mustChangePassword: false });
    });
    this.attempts.delete(`change:${user.id}`);
    return this.sendSession(reply, result);
  }

  listUsers() {
    return rows<Account>(
      this.store.db,
      sql`SELECT ${userColumns}, u.email FROM users u
      JOIN credentials c ON c.user_id = u.id ORDER BY u.username LIMIT 100`,
    );
  }

  listAudit() {
    return rows<AuditEvent>(
      this.store.db,
      sql`SELECT a.id, a.action, u.username AS actor, a.source,
      a.created_at AS "createdAt" FROM audit_events a LEFT JOIN users u ON u.id = a.actor_id
      ORDER BY a.created_at DESC, a.id DESC LIMIT 100`,
    );
  }

  create(
    input: Parameters<typeof createAccount>[1],
    actorId: string,
    requestId: string,
  ) {
    return createAccount(this.store, input, { id: actorId, requestId });
  }
}
