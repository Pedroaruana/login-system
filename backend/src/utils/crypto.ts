import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto"
import { env } from "../config/env"

// o segredo do 2FA fica criptografado no banco
const key = createHash("sha256").update(`2fa:${env.JWT_REFRESH_SECRET}`).digest()

export const encrypt = (text: string) => {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", key, iv)
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()])
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64")).join(".")
}

export const decrypt = (payload: string) => {
  const [iv, tag, data] = payload.split(".").map((p) => Buffer.from(p, "base64")) as [Buffer, Buffer, Buffer]
  const decipher = createDecipheriv("aes-256-gcm", key, iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8")
}
