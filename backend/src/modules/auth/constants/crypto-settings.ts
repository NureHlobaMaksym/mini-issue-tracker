export const CRYPTO_SETTINGS = {
  saltBytes: 16,
  encryptionKeyBytes: 32,
  encryptionIvBytes: 12,
  encryptionAlgorithm: "aes-256-gcm",
  keyBytes: 64,
  tokenBytes: 32,
  hexCharactersPerByte: 2,
  encoding: "hex",
  hashAlgorithm: "sha256",
  separator: ":",
  emptyByte: "00",
} as const;
export const TOKEN_PATTERN = new RegExp(
  `^[a-f0-9]{${CRYPTO_SETTINGS.tokenBytes * CRYPTO_SETTINGS.hexCharactersPerByte}}$`,
);
