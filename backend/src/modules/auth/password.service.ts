import { CRYPTO_SETTINGS as crypto } from "./constants/crypto-settings.js";
import {
  randomBytes,
  scrypt as derive,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
const scrypt = promisify(derive);
export const passwordService = {
  async hash(password: string) {
    const salt = randomBytes(crypto.saltBytes).toString(crypto.encoding);
    const key = (await scrypt(password, salt, crypto.keyBytes)) as Buffer;
    return `${salt}${crypto.separator}${key.toString(crypto.encoding)}`;
  },
  async verify(password: string, stored?: string) {
    const [salt, key] = stored?.split(crypto.separator) ?? [
      crypto.emptyByte.repeat(crypto.saltBytes),
      crypto.emptyByte.repeat(crypto.keyBytes),
    ];
    const derived = (await scrypt(password, salt!, crypto.keyBytes)) as Buffer;
    const expected = Buffer.from(key!, crypto.encoding);
    return (
      expected.length === derived.length &&
      timingSafeEqual(expected, derived) &&
      !!stored
    );
  },
  token: () => randomBytes(crypto.tokenBytes).toString(crypto.encoding),
  digest: (token: string) =>
    createHash(crypto.hashAlgorithm).update(token).digest(crypto.encoding),
};
