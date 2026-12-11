import { TaskInteractions1770000000000 } from "./migrations/1770000000000-task-interactions.js";
import { Global, Module, type DynamicModule } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import type { ApplicationSettings } from "../config/application-settings.js";
import { APPLICATION_SETTINGS } from "../shared/constants/injection-tokens.js";
import { DatabaseService } from "./database.service.js";
import { DATABASE_ENTITIES } from "./constants/database-entities.js";
import { ApplicationProjects1760000000000 } from "./migrations/1760000000000-application-projects.js";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
@Global()
@Module({})
export class DatabaseModule {
  static register(settings: ApplicationSettings): DynamicModule {
    mkdirSync(dirname(settings.values.DATABASE_PATH), { recursive: true });
    return {
      module: DatabaseModule,
      imports: [
        TypeOrmModule.forRoot({
          type: "better-sqlite3",
          database: settings.values.DATABASE_PATH,
          entities: DATABASE_ENTITIES,
          synchronize: false,
          migrations: [
            ApplicationProjects1760000000000,
            TaskInteractions1770000000000,
          ],
          migrationsRun: true,
          prepareDatabase: (db) => {
            db.pragma("foreign_keys = ON");
            db.pragma("journal_mode = WAL");
            db.pragma(
              `busy_timeout = ${settings.values.SQLITE_BUSY_TIMEOUT_MS}`,
            );
            db.function(
              "unicode_lower",
              { deterministic: true },
              (value: unknown) =>
                typeof value === "string"
                  ? value.toLocaleLowerCase("uk")
                  : value,
            );
          },
        }),
      ],
      providers: [
        DatabaseService,
        { provide: APPLICATION_SETTINGS, useValue: settings },
      ],
      exports: [DatabaseService, TypeOrmModule, APPLICATION_SETTINGS],
    };
  }
}
