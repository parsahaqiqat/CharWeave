import { Injectable, type OnApplicationShutdown } from "@nestjs/common";
import { connect } from "@charweave/db";

@Injectable()
export class Store implements OnApplicationShutdown {
  private readonly connection = connect();
  readonly db = this.connection.db;

  onApplicationShutdown() {
    return this.connection.close();
  }
}
