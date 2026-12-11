import { CRYPTO_SETTINGS } from "../modules/auth/constants/crypto-settings.js";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { CONFIGURATION_LIMITS } from "./constants/configuration-limits.js";
import { config } from "dotenv";
import { z } from "zod";
import { CONFIGURATION_DEFAULTS as defaults } from "./constants/configuration-defaults.js";
import { TIME_UNITS } from "../shared/constants/time-units.js";
config({
  path: [
    resolve(process.cwd(), ".env"),
    fileURLToPath(new URL("../../../.env", import.meta.url)),
  ],
  quiet: true,
});
const positive = z.coerce.number().int().positive();
const schema = z.object({
  INVITATION_ENCRYPTION_KEY: z
    .string()
    .regex(
      new RegExp(
        `^[a-f0-9]{${CRYPTO_SETTINGS.encryptionKeyBytes * CRYPTO_SETTINGS.hexCharactersPerByte}}$`,
      ),
      "Налаштуйте INVITATION_ENCRYPTION_KEY через npm run setup:env.",
    ),
  API_HOST: z.string().default(defaults.host),
  API_PORT: positive
    .max(CONFIGURATION_LIMITS.maximumPort)
    .default(defaults.port),
  DATABASE_PATH: z.string().default(defaults.databasePath),
  BODY_LIMIT_BYTES: positive.default(defaults.bodyLimitBytes),
  SQLITE_BUSY_TIMEOUT_MS: positive.default(defaults.sqliteBusyTimeoutMs),
  SESSION_COOKIE: z
    .string()
    .regex(/^[a-zA-Z0-9_]+$/)
    .default(defaults.sessionCookie),
  SESSION_LIFETIME_DAYS: positive.default(defaults.sessionLifetimeDays),
  INVITATION_LIFETIME_DAYS: positive.default(defaults.invitationLifetimeDays),
  AUTH_MAX_ATTEMPTS: positive.default(defaults.authAttempts),
  AUTH_WINDOW_SECONDS: positive.default(defaults.authWindowSeconds),
  ALLOWED_ORIGINS: z.string().default(defaults.allowedOrigins),
});
export class ApplicationSettings {
  readonly values;
  readonly authenticate;
  readonly dayMs =
    TIME_UNITS.millisecondsPerSecond *
    TIME_UNITS.secondsPerMinute *
    TIME_UNITS.minutesPerHour *
    TIME_UNITS.hoursPerDay;
  constructor(databasePath?: string, authenticate = true) {
    this.values = schema.parse({
      ...process.env,
      ...(databasePath ? { DATABASE_PATH: databasePath } : {}),
    });
    this.authenticate = authenticate;
  }
  get sessionLifetimeMs() {
    return this.values.SESSION_LIFETIME_DAYS * this.dayMs;
  }
  get invitationLifetimeMs() {
    return this.values.INVITATION_LIFETIME_DAYS * this.dayMs;
  }
}
