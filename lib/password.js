import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;
const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$/;

export function isBcryptHash(value) {
  return typeof value === "string" && BCRYPT_HASH_PATTERN.test(value);
}

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

// Verifies a password against either a bcrypt hash or a legacy plaintext value.
// Returns { valid, needsRehash } so callers can upgrade legacy rows on successful login.
export async function verifyPassword(plainPassword, storedPassword) {
  if (isBcryptHash(storedPassword)) {
    const valid = await bcrypt.compare(plainPassword, storedPassword);
    return { valid, needsRehash: false };
  }

  const valid = plainPassword === storedPassword;
  return { valid, needsRehash: valid };
}
