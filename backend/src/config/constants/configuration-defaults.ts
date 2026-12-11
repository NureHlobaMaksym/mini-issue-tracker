export const CONFIGURATION_DEFAULTS = {
  host: "127.0.0.1",
  port: 3000,
  databasePath: "./data/app.db",
  bodyLimitBytes: 32768,
  sqliteBusyTimeoutMs: 5000,
  sessionCookie: "mini_tracker_session",
  sessionLifetimeDays: 7,
  invitationLifetimeDays: 7,
  authAttempts: 12,
  authWindowSeconds: 60,
  allowedOrigins:
    "http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:3100,http://localhost:3100",
} as const;
