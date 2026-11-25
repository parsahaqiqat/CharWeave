import { randomBytes } from "node:crypto";
import {
  chownSync,
  closeSync,
  existsSync,
  fsyncSync,
  linkSync,
  lstatSync,
  openSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname } from "node:path";

const postgres = 70;
const runtime = 10001;
const files = [
  ["/run/charweave/db-root/password", postgres, postgres],
  ["/run/charweave/db-root/installation", postgres, postgres],
  ["/run/charweave/migration/password", runtime, postgres],
  ["/run/charweave/app-db/password", runtime, postgres],
  ["/run/charweave/security/mfa.key", runtime, runtime, true],
];

function syncDirectory(path) {
  const fd = openSync(path, "r");
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}

function generate(path, user, group) {
  const temp = `${path}.${randomBytes(8).toString("hex")}.tmp`;
  const fd = openSync(temp, "wx", 0o440);
  try {
    writeFileSync(fd, randomBytes(32).toString("hex") + "\n");
    chownSync(temp, user, group);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  try {
    linkSync(temp, path);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  } finally {
    unlinkSync(temp);
  }
  syncDirectory(dirname(path));
}

try {
  const existingDatabase = readdirSync("/var/lib/charweave-db").length > 0;
  for (const [path, user, group, addedInUpgrade] of files) {
    if (!existsSync(path)) {
      if (existingDatabase && !addedInUpgrade)
        throw new Error(
          "A database exists but a required credential is missing.",
        );
      generate(path, user, group);
    }
    const file = lstatSync(path);
    if (
      !file.isFile() ||
      file.uid !== user ||
      file.gid !== group ||
      (file.mode & 0o777) !== 0o440 ||
      !/^[a-f0-9]{64}\n$/.test(readFileSync(path, "utf8"))
    ) {
      throw new Error(
        "A required credential is invalid or has unexpected permissions.",
      );
    }
  }
  console.log("CharWeave database credentials are ready.");
} catch (error) {
  const message = error.code
    ? "Could not access persistent credentials or the database volume."
    : error.message;
  console.error(`Bootstrap stopped. ${message}`);
  process.exitCode = 1;
}
