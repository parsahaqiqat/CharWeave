import { Injectable } from "@nestjs/common";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { readFileSync } from "node:fs";
import { one, sql } from "@charweave/db";
import type { Executor } from "@charweave/db";
import { ApiError, conflict } from "./http.js";
import { Store } from "./store.js";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32(bytes: Buffer) {
  let result = "";
  let data = 0;
  let bits = 0;
  for (const value of bytes) {
    data = (data << 8) | value;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      result += alphabet[(data >> bits) & 31];
    }
  }
  if (bits) result += alphabet[(data << (5 - bits)) & 31];
  return result;
}

export function totp(secret: Buffer, step: number) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hmac = createHmac("sha1", secret).update(counter).digest();
  const offset = hmac[hmac.length - 1]! & 0x0f;
  return String((hmac.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(
    6,
    "0",
  );
}

type Factor = {
  eligible: boolean;
  enabled: boolean;
  sealedSecret: string;
  lastStep: string;
};
export const invalidMfa = () =>
  new ApiError(
    "INVALID_MFA_CODE",
    "The verification or recovery code is invalid or has already been used.",
    401,
  );

@Injectable()
export class Mfa {
  private readonly key: Buffer;

  constructor(private readonly store: Store) {
    const value = readFileSync(
      "/run/charweave/security/mfa.key",
      "utf8",
    ).trim();
    if (!/^[0-9a-f]{64}$/.test(value))
      throw new Error("The MFA encryption key file is invalid.");
    this.key = Buffer.from(value, "hex");
  }

  async validateKey() {
    const fingerprint = createHash("sha256").update(this.key).digest("hex");
    await this.store.db.execute(sql`INSERT INTO mfa_keys (id, fingerprint)
      VALUES (true, ${fingerprint}) ON CONFLICT DO NOTHING`);
    const stored = await one<{ fingerprint: string }>(
      this.store.db,
      sql`SELECT fingerprint FROM mfa_keys WHERE id`,
    );
    if (stored?.fingerprint !== fingerprint)
      throw new Error(
        "The MFA encryption key does not match this installation.",
      );
  }

  private seal(id: string, bytes: Buffer) {
    const nonce = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.key, nonce);
    cipher.setAAD(Buffer.from(`charweave:mfa:${id}`));
    const encrypted = Buffer.concat([cipher.update(bytes), cipher.final()]);
    return Buffer.concat([nonce, cipher.getAuthTag(), encrypted]).toString(
      "base64url",
    );
  }

  private open(id: string, encoded: string) {
    const bytes = Buffer.from(encoded, "base64url");
    const decipher = createDecipheriv(
      "aes-256-gcm",
      this.key,
      bytes.subarray(0, 12),
    );
    decipher.setAAD(Buffer.from(`charweave:mfa:${id}`));
    decipher.setAuthTag(bytes.subarray(12, 28));
    return Buffer.concat([
      decipher.update(bytes.subarray(28)),
      decipher.final(),
    ]);
  }

  private recoveryDigest(code: string) {
    return createHmac("sha256", this.key)
      .update(`charweave:recovery:${code.toLowerCase()}`)
      .digest("hex");
  }

  factor(db: Executor, id: string) {
    return one<Factor>(
      db,
      sql`SELECT sealed_secret AS "sealedSecret", last_step::text AS "lastStep",
      (enrolled_at IS NOT NULL) AS enabled, (pending_until > now()) AS eligible
      FROM mfa_factors WHERE user_id = ${id}`,
    );
  }

  async begin(db: Executor, id: string) {
    const secret = randomBytes(20);
    const existing = await this.factor(db, id);
    if (existing?.enabled)
      throw conflict("Two-factor authentication is already enabled.");
    await db.execute(sql`INSERT INTO mfa_factors (user_id, sealed_secret, pending_until)
      VALUES (${id}, ${this.seal(id, secret)}, now() + interval '10 minutes')
      ON CONFLICT (user_id) DO UPDATE SET sealed_secret = EXCLUDED.sealed_secret, pending_until = EXCLUDED.pending_until`);
    return { secret: base32(secret) };
  }

  private matchStep(id: string, factor: Factor, code: string) {
    const current = Math.floor(Date.now() / 30000);
    const secret = this.open(id, factor.sealedSecret);
    for (const step of [current, current - 1, current + 1]) {
      if (step <= Number(factor.lastStep)) continue;
      if (timingSafeEqual(Buffer.from(totp(secret, step)), Buffer.from(code)))
        return step;
    }
    throw invalidMfa();
  }

  async confirm(db: Executor, id: string, code: string) {
    const factor = await this.factor(db, id);
    if (!factor?.eligible || factor.enabled)
      throw conflict("Start an enrollment to get a new setup key.");
    const step = this.matchStep(id, factor, code);
    await db.execute(
      sql`UPDATE mfa_factors SET enrolled_at = now(), last_step = ${step} WHERE user_id = ${id}`,
    );
    const codes = Array.from({ length: 10 }, () =>
      randomBytes(12).toString("hex"),
    );
    const values = codes.map(
      (code) => sql`(${id}, ${this.recoveryDigest(code)})`,
    );
    await db.execute(
      sql`INSERT INTO mfa_recovery_codes (user_id, digest) VALUES ${sql.join(values, sql`, `)}`,
    );
    return codes;
  }

  async authenticate(db: Executor, id: string, factor: Factor, code: string) {
    if (/^[0-9]{6}$/.test(code)) {
      const step = this.matchStep(id, factor, code);
      const consumed = await one(
        db,
        sql`UPDATE mfa_factors SET last_step = ${step}
        WHERE user_id = ${id} AND last_step < ${step} RETURNING user_id`,
      );
      if (!consumed) throw invalidMfa();
    } else {
      const consumed = await one(
        db,
        sql`DELETE FROM mfa_recovery_codes WHERE user_id = ${id} AND digest = ${this.recoveryDigest(code)}
        RETURNING user_id`,
      );
      if (!consumed) throw invalidMfa();
    }
  }
}
