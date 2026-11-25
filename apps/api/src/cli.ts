#!/usr/bin/env node
import "reflect-metadata";
import { parseArgs } from "node:util";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import {
  auditReason,
  password,
  userInput,
  username,
} from "@charweave/contracts";
import { checkSchema, rows, sql } from "@charweave/db";
import { createAccount, recoverAdmin } from "./accounts.js";
import { Store } from "./store.js";
import { ApiError, parse } from "./http.js";

async function readPassword(fromStdin: boolean) {
  if (fromStdin && !process.stdin.isTTY) {
    const chunks: Buffer[] = [];
    let bytes = 0;
    for await (const chunk of process.stdin) {
      const buffer = Buffer.from(chunk);
      bytes += buffer.length;
      if (bytes > 1024)
        throw new ApiError(
          "PASSWORD_INPUT",
          "Password input is too long.",
          400,
        );
      chunks.push(buffer);
    }
    return Buffer.concat(chunks)
      .toString("utf8")
      .replace(/\r?\n$/, "");
  }
  if (fromStdin || !process.stdin.isTTY) {
    throw new ApiError(
      "PASSWORD_INPUT",
      "Use an interactive terminal or pipe protected input with --password-stdin.",
      400,
    );
  }
  const output = new Writable({
    write(_chunk, _encoding, callback) {
      callback();
    },
  });
  const reader = createInterface({
    input: process.stdin,
    output,
    terminal: true,
    historySize: 0,
  });
  try {
    process.stderr.write("Password (hidden): ");
    const first = await reader.question("");
    process.stderr.write("\nConfirm password (hidden): ");
    const second = await reader.question("");
    process.stderr.write("\n");
    if (first !== second)
      throw new ApiError("PASSWORD_INPUT", "The passwords differ.", 400);
    return first;
  } finally {
    reader.close();
    output.end();
  }
}

async function cli() {
  const [group, command, ...args] = process.argv.slice(2);
  if (group === "version" && !command) {
    console.log("CharWeave 0.1.0");
    return;
  }
  const isCreate = group === "admin" && command === "create";
  const isRecovery = group === "admin" && command === "recover";
  const isList = group === "admin" && command === "list" && args.length === 0;
  const isDoctor = group === "doctor" && !command;
  if (!isCreate && !isRecovery && !isList && !isDoctor) {
    throw new ApiError(
      "USAGE",
      "Usage: charweave admin create --username NAME --email ADDRESS [--password-stdin] | admin recover --username NAME --reason REASON --confirm | admin list | doctor | version",
      400,
    );
  }
  let input;
  if (isCreate) {
    const { values } = parseArgs({
      args,
      options: {
        username: { type: "string" },
        email: { type: "string" },
        "password-stdin": { type: "boolean" },
      },
    });
    if (!values.username || !values.email)
      throw new ApiError("USAGE", "Supply --username and --email.", 400);
    input = parse(userInput, {
      username: values.username,
      displayName: values.username,
      email: values.email,
      password: await readPassword(values["password-stdin"] ?? false),
    });
  }
  let recovery;
  if (isRecovery) {
    const { values } = parseArgs({
      args,
      options: {
        username: { type: "string" },
        reason: { type: "string" },
        confirm: { type: "boolean" },
      },
    });
    if (!values.confirm)
      throw new ApiError(
        "RECOVERY_CONFIRMATION",
        "Supply --confirm to reset the administrator’s password and MFA.",
        403,
      );
    recovery = {
      username: parse(username, values.username),
      reason: parse(auditReason, values.reason),
      password: parse(password, await readPassword(false)),
    };
  }
  const store = new Store();
  try {
    await checkSchema(store.db);
    if (input) {
      const account = await createAccount(store, input);
      console.log(
        JSON.stringify({
          id: account.id,
          username: account.username,
          role: "installation_admin",
          status: "enrolled",
        }),
      );
    } else if (recovery) {
      const id = await recoverAdmin(
        store,
        recovery.username,
        recovery.reason,
        recovery.password,
      );
      console.log(
        JSON.stringify({
          id,
          username: recovery.username,
          status: "recovered",
        }),
      );
    } else if (isList) {
      console.log(
        JSON.stringify(
          await rows(
            store.db,
            sql`SELECT id, username FROM users WHERE is_admin ORDER BY username`,
          ),
        ),
      );
    } else {
      console.log("The runtime database and schema are ready.");
    }
  } finally {
    await store.onApplicationShutdown();
  }
}

cli().catch((error: unknown) => {
  if (error instanceof ApiError) {
    console.error(error.message);
    const status = error.getStatus();
    process.exitCode =
      status === 409 || status === 404 ? 3 : status === 403 ? 4 : 2;
  } else if (
    error instanceof TypeError &&
    "code" in error &&
    String(error.code).startsWith("ERR_PARSE_ARGS")
  ) {
    console.error(
      "Invalid arguments. Run charweave without arguments to see usage.",
    );
    process.exitCode = 2;
  } else {
    console.error("CharWeave CLI could not connect to a compatible database.");
    process.exitCode = 5;
  }
});
