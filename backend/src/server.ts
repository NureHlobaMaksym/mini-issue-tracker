import { createApp } from "./app.js";
import { ApplicationSettings } from "./config/application-settings.js";
const settings = new ApplicationSettings();
const app = await createApp(settings.values.DATABASE_PATH);
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.once(signal, () => {
    void app.close();
  });
await app.listen({
  host: settings.values.API_HOST,
  port: settings.values.API_PORT,
});
console.log(`Mini Issue Tracker API ready on port ${settings.values.API_PORT}`);
