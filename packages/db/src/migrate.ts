import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { connect, rows, schemaVersion, sql } from "./index.js";

const location = new URL("../migrations/", import.meta.url);
const names = (await readdir(location))
  .filter((name) => /^\d{3}_[a-z_]+\.sql$/.test(name))
  .sort();

if (names.at(-1) !== schemaVersion)
  throw new Error(
    "Migration files do not match the application schema version.",
  );

const migrations = await Promise.all(
  names.map(async (id) => {
    const contents = await readFile(new URL(id, location), "utf8");
    return {
      id,
      contents,
      checksum: createHash("sha256").update(contents).digest("hex"),
    };
  }),
);

const connection = connect("migration", 1);
try {
  await connection.db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(70829, 1)`);
    await tx.execute(sql`CREATE TABLE IF NOT EXISTS schema_migrations (
      id text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now()
    )`);
    await tx.execute(sql`GRANT SELECT ON schema_migrations TO cw_app`);
    const applied = await rows<{ id: string; checksum: string }>(
      tx,
      sql`SELECT id, checksum FROM schema_migrations ORDER BY id`,
    );
    if (
      applied.some(
        (entry, index) =>
          entry.id !== migrations[index]?.id ||
          entry.checksum !== migrations[index]?.checksum,
      )
    ) {
      throw new Error("Applied migration history differs from this checkout.");
    }
    for (const migration of migrations.slice(applied.length)) {
      await tx.execute(sql.raw(migration.contents));
      await tx.execute(
        sql`INSERT INTO schema_migrations (id, checksum) VALUES (${migration.id}, ${migration.checksum})`,
      );
    }
  });
  console.log(`Database schema ready at ${schemaVersion}.`);
} finally {
  await connection.close();
}
