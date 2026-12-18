import { createApp } from "./app.js";
const app = await createApp(process.env.DATABASE_PATH ?? "./data/app.db");
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => {
    void app.close();
  });
await app.listen({
  host: process.env.HOST ?? "127.0.0.1",
  port: Number(process.env.PORT ?? 3000),
});
console.log("Mini Issue Tracker API ready on port 3000");
