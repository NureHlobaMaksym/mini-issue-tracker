import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { CRYPTO_SETTINGS as crypto } from "../auth/constants/crypto-settings.js";
export const invitationTokenService = {
  encrypt(token: string, secret: string) {
    const iv = randomBytes(crypto.encryptionIvBytes),
      cipher = createCipheriv(
        crypto.encryptionAlgorithm,
        Buffer.from(secret, crypto.encoding),
        iv,
      );
    const ciphertext = Buffer.concat([
      cipher.update(token, "utf8"),
      cipher.final(),
    ]);
    return [iv, cipher.getAuthTag(), ciphertext]
      .map((value) => value.toString(crypto.encoding))
      .join(".");
  },
  decrypt(value: string, secret: string) {
    try {
      const [iv, tag, ciphertext] = value
        .split(".")
        .map((part) => Buffer.from(part, crypto.encoding));
      const cipher = createDecipheriv(
        crypto.encryptionAlgorithm,
        Buffer.from(secret, crypto.encoding),
        iv!,
      );
      cipher.setAuthTag(tag!);
      return Buffer.concat([
        cipher.update(ciphertext!),
        cipher.final(),
      ]).toString("utf8");
    } catch {
      return null;
    }
  },
};
