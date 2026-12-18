import type { DatabaseSync } from "node:sqlite";
export class UserService {
  constructor(private db: DatabaseSync) {}
  list() {
    return this.db.prepare("SELECT * FROM users ORDER BY id").all();
  }
}
