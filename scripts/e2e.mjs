import "../backend/test-env.mjs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { preview } from "vite";
import { createApp } from "../backend/dist/app.js";

const host = "127.0.0.1";
async function run(...args) {
  const child = spawn(process.execPath, args, {
    cwd: resolve("e2e"),
    stdio: "inherit",
  });
  const [code, signal] = await once(child, "exit");
  if (code !== 0) throw new Error("E2E process failed: " + (signal ?? code));
}

// The two original runs have separate login limits and databases.
async function suite(files, verifyStorage = false) {
  const socket = createServer().listen(0, host);
  await once(socket, "listening");
  const { port } = socket.address();
  socket.close();
  await once(socket, "close");
  process.env.LR3_ORIGIN = process.env.ALLOWED_ORIGINS = "http://" + host + ":" + port;
  const dir = await mkdtemp(join(tmpdir(), "tracker-e2e-"));
  const file = join(dir, "test.sqlite");
  try {
    const app = await createApp(file);
    try {
      await app.listen({ host, port: 0 });
      const web = await preview({
        root: resolve("frontend"),
        configFile: false,
        preview: {
          host, port, strictPort: true,
          proxy: {
            "/api": {
              target: await app.nest.getUrl(),
              rewrite: (path) => path.replace(/^\/api/, ""),
            },
          },
        },
      });
      try {
        await run("--test", "--test-concurrency=1", ...files);
      } finally {
        await web.close();
      }
    } finally {
      await app.close();
    }
    if (verifyStorage) await run("storage.cjs", file);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

await suite(["concurrent.test.ts", "editing.test.ts"]);
await suite(["comments.test.ts", "unicode-ui.test.ts", "extensions.test.ts", "swagger.test.ts"], true);
