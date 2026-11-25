import { AsyncLocalStorage } from "node:async_hooks";
import { Injectable, type OnApplicationShutdown } from "@nestjs/common";
import { connect, sql } from "@charweave/db";

type Db = ReturnType<typeof connect>["db"];
type Transaction = Parameters<Parameters<Db["transaction"]>[0]>[0];

@Injectable()
export class Store implements OnApplicationShutdown {
  private readonly connection = connect();
  private readonly scope = new AsyncLocalStorage<Transaction>();

  get db() {
    return this.scope.getStore() ?? this.connection.db;
  }

  // Hold account and session authorization through the final read or write.
  withAccess<T>(write: boolean, action: () => Promise<T>): Promise<T> {
    return this.connection.db.transaction(async (tx) => {
      await tx.execute(
        write
          ? sql`SELECT pg_advisory_xact_lock(70829, 3)`
          : sql`SELECT pg_advisory_xact_lock_shared(70829, 3)`,
      );
      return this.scope.run(tx, action);
    });
  }

  onApplicationShutdown() {
    return this.connection.close();
  }
}
