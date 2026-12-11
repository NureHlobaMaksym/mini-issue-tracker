import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { copyFileSync, constants, existsSync, chmodSync } from "node:fs";
import { fileURLToPath } from "node:url";
const target = fileURLToPath(new URL("../.env", import.meta.url));
if (!existsSync(target)) {
  copyFileSync(
    fileURLToPath(new URL("../.env.example", import.meta.url)),
    target,
    constants.COPYFILE_EXCL,
  );
  chmodSync(target, 0o600);
}
const envText = readFileSync(target, "utf8");
const keyPattern = /^INVITATION_ENCRYPTION_KEY=(.*)$/m;
const key = envText.match(keyPattern)?.[1]?.trim();
if (!key) {
  const line = `INVITATION_ENCRYPTION_KEY=${randomBytes(32).toString("hex")}`;
  writeFileSync(
    target,
    keyPattern.test(envText)
      ? envText.replace(keyPattern, line)
      : `${envText}\n${line}\n`,
    { mode: 0o600 },
  );
}
chmodSync(target, 0o600);
