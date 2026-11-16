import type { Request, Response } from "express"
import bcrypt from "bcryptjs"
import { randomBytes } from "node:crypto"
import { isValidObjectId } from "mongoose"
import { Secret } from "otpauth"
import { z } from "zod"
import { Session } from "../models/Session"
import { User } from "../models/User"
import type { AuthedRequest } from "../middleware/auth"
import { decrypt, encrypt } from "../utils/crypto"
import { email, name, password } from "../utils/schemas"
import { clearRefreshCookie } from "../utils/session"
import { hashToken } from "../utils/tokens"
import { checkSecondFactor, publicUser, totp, type UserDoc } from "../utils/user"
import { issueVerification } from "./authController"

const profileSchema = z.object({ name: name.optional(), email: email.optional(), password: z.string().optional() })
const passwordSchema = z.object({ currentPassword: z.string().optional(), newPassword: password })
const confirmSchema = z.object({ password: z.string().optional(), confirm: z.string().optional() })
const codeSchema = z.object({ code: z.string().min(6).max(20) })
const disableSchema = z.object({ password: z.string().optional(), code: z.string().min(6).max(20) })

const load = async (req: Request) => User.findById((req as AuthedRequest).userId)
const sidOf = (req: Request) => (req as AuthedRequest).sid

// contas sem senha (login social) confirmam digitando o próprio email
const confirmed = async (u: UserDoc, input: { password?: string; confirm?: string }) => {
  if (u.passwordHash) return !!input.password && (await bcrypt.compare(input.password, u.passwordHash))
  return input.confirm?.trim().toLowerCase() === u.email
}

const wrongConfirm = (u: UserDoc) => ({
  msg: u.passwordHash ? "Senha incorreta" : "Digite seu email para confirmar",
})

export const updateProfile = async (req: Request, res: Response) => {
  const data = profileSchema.parse(req.body)
  const user = await load(req)
  if (!user) return res.status(401).json({ msg: "Usuário não encontrado" })

  if (data.name) user.name = data.name

  if (data.email && data.email !== user.email) {
    if (!(await confirmed(user, { password: data.password, confirm: data.password }))) {
      return res.status(400).json(wrongConfirm(user))
    }
    if (await User.exists({ email: data.email })) return res.status(409).json({ msg: "Email já cadastrado" })

    user.email = data.email
    user.emailVerified = false
    await issueVerification(user)
  } else {
    await user.save()
  }

  return res.json({ user: publicUser(user) })
}

export const changePassword = async (req: Request, res: Response) => {
  const data = passwordSchema.parse(req.body)
  const user = await load(req)
  if (!user) return res.status(401).json({ msg: "Usuário não encontrado" })

  if (user.passwordHash) {
    if (!data.currentPassword || !(await bcrypt.compare(data.currentPassword, user.passwordHash))) {
      return res.status(400).json({ msg: "Senha atual incorreta" })
    }
  }

  user.passwordHash = await bcrypt.hash(data.newPassword, 12)
  await user.save()

  // derruba os outros dispositivos
  await Session.deleteMany({ userId: user.id, _id: { $ne: sidOf(req) } })
  return res.json({ msg: "Senha alterada" })
}

export const deleteAccount = async (req: Request, res: Response) => {
  const data = confirmSchema.parse(req.body)
  const user = await load(req)
  if (!user) return res.status(401).json({ msg: "Usuário não encontrado" })

  if (!(await confirmed(user, data))) return res.status(400).json(wrongConfirm(user))

  await Session.deleteMany({ userId: user.id })
  await user.deleteOne()
  clearRefreshCookie(res)
  return res.json({ msg: "Conta excluída" })
}

export const listSessions = async (req: Request, res: Response) => {
  const sessions = await Session.find({ userId: (req as AuthedRequest).userId }).sort({ lastUsed: -1 })

  return res.json({
    sessions: sessions.map((s) => ({
      id: s.id as string,
      userAgent: s.userAgent,
      ip: s.ip,
      remember: s.remember,
      createdAt: s.createdAt,
      lastUsed: s.lastUsed,
      current: s.id === sidOf(req),
    })),
  })
}

export const revokeSession = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  if (!isValidObjectId(id) || id === sidOf(req)) return res.status(404).json({ msg: "Sessão não encontrada" })

  const { deletedCount } = await Session.deleteOne({ _id: id, userId: (req as AuthedRequest).userId })
  if (!deletedCount) return res.status(404).json({ msg: "Sessão não encontrada" })

  return res.json({ msg: "Sessão encerrada" })
}

export const revokeOtherSessions = async (req: Request, res: Response) => {
  await Session.deleteMany({ userId: (req as AuthedRequest).userId, _id: { $ne: sidOf(req) } })
  return res.json({ msg: "Outras sessões encerradas" })
}

export const twoFactorSetup = async (req: Request, res: Response) => {
  const user = await load(req)
  if (!user) return res.status(401).json({ msg: "Usuário não encontrado" })
  if (user.twoFactorEnabled) return res.status(409).json({ msg: "2FA já está ativo" })

  const secret = new Secret({ size: 20 }).base32
  user.twoFactorPending = encrypt(secret)
  await user.save()

  return res.json({ secret, uri: totp(secret, user.email).toString() })
}

export const twoFactorEnable = async (req: Request, res: Response) => {
  const data = codeSchema.parse(req.body)
  const user = await load(req)
  if (!user) return res.status(401).json({ msg: "Usuário não encontrado" })
  if (!user.twoFactorPending) return res.status(400).json({ msg: "Inicie a configuração primeiro" })

  const secret = decrypt(user.twoFactorPending)
  if (totp(secret, user.email).validate({ token: data.code.replace(/\s/g, ""), window: 1 }) === null) {
    return res.status(400).json({ msg: "Código incorreto" })
  }

  const recoveryCodes = Array.from({ length: 8 }, () => {
    const hex = randomBytes(5).toString("hex")
    return `${hex.slice(0, 5)}-${hex.slice(5)}`
  })

  user.twoFactorSecret = user.twoFactorPending
  user.twoFactorPending = undefined
  user.twoFactorEnabled = true
  user.recoveryHashes = recoveryCodes.map(hashToken)
  await user.save()

  return res.json({ recoveryCodes, user: publicUser(user) })
}

export const twoFactorDisable = async (req: Request, res: Response) => {
  const data = disableSchema.parse(req.body)
  const user = await load(req)
  if (!user) return res.status(401).json({ msg: "Usuário não encontrado" })
  if (!user.twoFactorEnabled) return res.status(400).json({ msg: "2FA não está ativo" })

  if (!(await confirmed(user, { password: data.password, confirm: data.password }))) {
    return res.status(400).json(wrongConfirm(user))
  }
  if (!(await checkSecondFactor(user, data.code))) return res.status(400).json({ msg: "Código incorreto" })

  user.twoFactorEnabled = false
  user.twoFactorSecret = undefined
  user.twoFactorPending = undefined
  user.recoveryHashes = []
  await user.save()

  return res.json({ user: publicUser(user) })
}
