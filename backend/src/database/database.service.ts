import { Inject, Injectable } from "@nestjs/common";
import { DataSource, type EntityManager } from "typeorm";
@Injectable()
export class DatabaseService {
  private pending: Promise<unknown> = Promise.resolve();
  constructor(
    @Inject(DataSource)
    private source: DataSource,
  ) {}
  run<T>(operation: (manager: EntityManager) => Promise<T>): Promise<T> {
    const result = this.pending.then(() => this.source.transaction(operation));
    this.pending = result.catch(() => undefined);
    return result;
  }
}
