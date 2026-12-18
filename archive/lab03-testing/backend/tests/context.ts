import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestContext } from "node:test";
import { createApp } from "../src/app.js";
export async function context(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "tracker-test-"));
  const dbPath = join(dir, "test.db");
  const app = await createApp(dbPath);
  await app.ready();
  t.after(async () => {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const create = async (
    payload: Record<string, unknown> = { title: "Тестова заявка" },
  ) => {
    const response = await app.inject({
      method: "POST",
      url: "/issues",
      payload,
    });
    return response.json();
  };
  return { app, create, dbPath };
}
