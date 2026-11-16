import type { Request, Response } from "express"
import { TOTP, Secret } from "otpauth"
import { env } from "../config/env"
import { User } from "../models/User"
import { decrypt } from "./crypto"
import { startSession } from "./session"
import { hashToken, signChallenge } from "./tokens"

export type UserDoc = InstanceType<typeof User>

export const MAX_FAILS = 5
export const LOCK_MS = 15 * 60 * 1000

export const publicUser = (u: UserDoc) => ({
  id: u.id as string,
  name: u.name,
  email: u.email,
  role: u.role,
  emailVerified: u.emailVerified,
  twoFactorEnabled: u.twoFactorEnabled,
  hasPassword: !!u.passwordHash,
  providers: u.providers.map((p) => p.name),
  createdAt: u.createdAt,
})

export const roleFor = (email: string) => (env.ADMIN_EMAILS.includes(email) ? "admin" : "user")

export const totp = (secret: string, label: string) =>
  new TOTP({ issuer: "Login System", label, secret: Secret.fromBase32(secret), digits: 6, period: 30 })

export const lockMessage = (u: UserDoc) => {
  if (!u.lockUntil || u.lockUntil <= new Date()) return null
  const min = Math.ceil((u.lockUntil.getTime() - Date.now()) / 60000)
  return `Conta bloqueada por tentativas erradas. Tente de novo em ${min} min`
}

export const registerFailure = async (u: UserDoc) => {
  u.failedLogins += 1
  if (u.failedLogins >= MAX_FAILS) {
    u.lockUntil = new Date(Date.now() + LOCK_MS)
    u.failedLogins = 0
  }
  await u.save()
}

export const clearFailures = async (u: UserDoc) => {
  if (u.failedLogins === 0 && !u.lockUntil) return
  u.failedLogins = 0
  u.lockUntil = undefined
  await u.save()
}

// aceita o código do app ou um código de recuperação (que só vale uma vez)
export const checkSecondFactor = async (u: UserDoc, code: string) => {
  const clean = code.replace(/\s/g, "").toLowerCase()

  if (u.twoFactorSecret && /^\d{6}$/.test(clean)) {
    return totp(decrypt(u.twoFactorSecret), u.email).validate({ token: clean, window: 1 }) !== null
  }

  const idx = u.recoveryHashes.indexOf(hashToken(clean))
  if (idx === -1) return false

  u.recoveryHashes.splice(idx, 1)
  await u.save()
  return true
}

// promove quem está em ADMIN_EMAILS, mas nunca rebaixa
export const syncAdmin = async (u: UserDoc) => {
  if (u.role !== "admin" && roleFor(u.email) === "admin") {
    u.role = "admin"
    await u.save()
  }
}

// último passo do login: pede o 2FA ou abre a sessão
export const finishLogin = async (req: Request, res: Response, u: UserDoc, remember: boolean) => {
  if (u.twoFactorEnabled) {
    return res.json({ twoFactor: true, challenge: signChallenge(u.id, remember) })
  }

  const token = await startSession(req, res, u.id, remember)
  return res.json({ token, user: publicUser(u) })
}
