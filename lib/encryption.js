// Server-only AES-256-CBC helpers. The key comes from APP_ENCRYPTION_SECRET and is never logged.
// Note: an older key was committed to git history; anything encrypted with it must be re-encrypted.
import crypto from "crypto";

const ALGORITHM = "aes-256-cbc";

function getKey() {
    const secret = process.env.APP_ENCRYPTION_SECRET;
    if (!secret) throw new Error("APP_ENCRYPTION_SECRET is missing in the environment");
    return crypto.createHash("sha256").update(secret, "utf8").digest();
}

export function encryptValue(value) {
    if (value === null || value === undefined) return value;
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
    const encrypted = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
    return `${iv.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptValue(encryptedValue) {
    if (encryptedValue === null || encryptedValue === undefined) return encryptedValue;

    const [ivHex, dataHex] = String(encryptedValue).split(":");
    if (!ivHex || !dataHex) throw new Error("Invalid encrypted format. Expected iv:ciphertext");
    if (ivHex.length !== 32) throw new Error("Invalid IV length");
    if (dataHex.length % 32 !== 0) throw new Error("Ciphertext corrupted or truncated");

    const decipher = crypto.createDecipheriv(ALGORITHM, getKey(), Buffer.from(ivHex, "hex"));
    const decrypted = Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]);
    return decrypted.toString("utf8");
}
