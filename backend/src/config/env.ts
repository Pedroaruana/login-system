import "dotenv/config"
import { z } from "zod"

const schema = z.object({
  PORT: z.coerce.number().default(5000),
  MONGO_URI: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET precisa de 32+ caracteres"),
  JWT_REFRESH_SECRET: z.string().min(32, "JWT_REFRESH_SECRET precisa de 32+ caracteres"),
  CLIENT_URL: z.string().url().default("http://localhost:5173"),
  API_URL: z.string().url().optional(),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  ADMIN_EMAILS: z
    .string()
    .default("")
    .transform((s) => s.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean)),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : 587)),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
})

// no Vercel o endereço do site já vem pronto, então CLIENT_URL não precisa ser definido
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
const source = {
  ...process.env,
  CLIENT_URL: process.env.CLIENT_URL || (vercelUrl ? `https://${vercelUrl}` : undefined),
}

const parsed = schema.safeParse(source)

if (!parsed.success) {
  console.error("Variáveis de ambiente inválidas:", z.flattenError(parsed.error).fieldErrors)
  process.exit(1)
}

export const env = { ...parsed.data, API_URL: parsed.data.API_URL ?? parsed.data.CLIENT_URL }
