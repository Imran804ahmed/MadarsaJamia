import crypto from "crypto";


const ALGORITHM = "aes-256-cbc";
const SECRET = '9f3d8c7a2e1b4c6d9a0f3e8b7c2d1a6f4e9b8c7d5a3f1e2c6b9d0a7e4f3c2b1';
// const SECRET = process.env.ENCRYPTION_SECRET;
console.log("process.env.DATABASE_NAME-->",process.env.DATABASE_NAME)

if (!SECRET) {
    throw new Error("APP_ENCRYPTION_SECRET is missing in .env");
}

// ✅ 32-byte key Buffer
function generateKey(secretKey) {
    return crypto.createHash("sha256").update(secretKey, "utf8").digest();
}

// ✅ Global Encrypt (works for any string field)
export function encryptValue(value) {
    if (value === null || value === undefined) return value;

    console.log("SECRET---->", SECRET)
    const key = generateKey(SECRET);
    const iv = crypto.randomBytes(16);

    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    const encrypted = Buffer.concat([
        cipher.update(String(value), "utf8"),
        cipher.final(),
    ]);

    return `${iv.toString("hex")}:${encrypted.toString("hex")}`;
}

// ✅ Global Decrypt (works for any string field)
export function decryptValue(encryptedValue) {
    if (encryptedValue === null || encryptedValue === undefined) return encryptedValue;

    const [ivHex, dataHex] = String(encryptedValue).split(":");
    if (!ivHex || !dataHex) throw new Error("Invalid encrypted format. Expected iv:ciphertext");

    // IV must be 16 bytes => 32 hex chars
    if (ivHex.length !== 32) throw new Error("Invalid IV length");

    // Cipher must be multiple of 16 bytes => hex multiple of 32 chars
    if (dataHex.length % 32 !== 0) throw new Error("Ciphertext corrupted or truncated");

    const key = generateKey(SECRET);
    const iv = Buffer.from(ivHex, "hex");
    const encryptedData = Buffer.from(dataHex, "hex");

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);

    const decrypted = Buffer.concat([
        decipher.update(encryptedData),
        decipher.final(),
    ]);

    return decrypted.toString("utf8");
}
