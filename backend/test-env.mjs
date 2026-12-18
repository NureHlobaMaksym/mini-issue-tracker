// Set before dotenv reads application settings. Test credentials never enter .env.
import { randomBytes } from "node:crypto";

Object.assign(process.env, {
  NODE_ENV: "test",
  INVITATION_ENCRYPTION_KEY: randomBytes(32).toString("hex"),
  DATABASE_PATH: ":memory:",
  SESSION_COOKIE: "mini_tracker_session",
  AUTH_MAX_ATTEMPTS: "12",
  AUTH_WINDOW_SECONDS: "60",
  BODY_LIMIT_BYTES: "32768",
  SQLITE_BUSY_TIMEOUT_MS: "5000",
  SESSION_LIFETIME_DAYS: "7",
  INVITATION_LIFETIME_DAYS: "7",
  API_PORT: "3000",
  ALLOWED_ORIGINS: "http://127.0.0.1:5173,http://localhost:5173",
});
