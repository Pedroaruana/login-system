import type { Request, Response } from "express"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { z } from "zod"
import { Session } from "../models/Session"
import { User } from "../models/User"
import type { AuthedRequest } from "../middleware/auth"
import { sendLink } from "../utils/mail"
import { email, name, password } from "../utils/schemas"
import { clearRefreshCookie, COOKIE, renewSession, startSession } from "../utils/session"
import { generateLinkToken, hashToken, verifyChallenge, verifyRefresh } from "../utils/tokens"
import {
  checkSecondFactor,
  clearFailures,
  finishLogin,
  lockMessage,
  publicUser,
  registerFailure,
  roleFor,
  syncAdmin,
} from "../utils/user"

const registerSchema = z.object({ name, email, password })
const loginSchema = z.object({ email, password: z.string().min(1), remember: z.boolean().default(false) })
const twoFactorSchema = z.object({ challenge: z.string().min(1), code: z.string().min(6).max(20) })
const forgotSchema = z.object({ email })
const resetSchema = z.object({ token: z.string().min(1), password })
const tokenSchema = z.object({ token: z.string().min(1) })

// hash fixo para o tempo de resposta não revelar se o email existe
const DUMMY_HASH = bcrypt.hashSync("dummy-password-1", 10)

const issueVerification = async (user: InstanceType<typeof User>) => {
  const { token, hash } = generateLinkToken()
  user.verifyTokenHash = hash
  user.verifyTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000)
  await user.save()
  sendLink("verify", user.email, token)
}

export { issueVerification }

export const register = async (req: Request, res: Response) => {
  const data = registerSchema.parse(req.body)

  if (await User.exists({ email: data.email })) {
    return res.status(409).json({ msg: "Email já cadastrado" })
  }

  const user = await User.create({
    name: data.name,
    email: data.email,
    passwordHash: await bcrypt.hash(data.password, 12),
    role: roleFor(data.email),
  })
  await issueVerification(user)

  const token = await startSession(req, res, user.id, false)
  return res.status(201).json({ token, user: publicUser(user) })
}

export const login = async (req: Request, res: Response) => {
  const data = loginSchema.parse(req.body)
  const user = await User.findOne({ email: data.email })

  if (user) {
    const locked = lockMessage(user)
    if (locked) return res.status(423).json({ msg: locked })
  }

  const valid = await bcrypt.compare(data.password, user?.passwordHash ?? DUMMY_HASH)

  if (!user || !user.passwordHash || !valid) {
    if (user) await registerFailure(user)
    return res.status(401).json({ msg: "Email ou senha incorretos" })
  }

  if (user.banned) return res.status(403).json({ msg: "Conta suspensa" })

  await clearFailures(user)
  await syncAdmin(user)
  return finishLogin(req, res, user, data.remember)
}

export const twoFactorLogin = async (req: Request, res: Response) => {
  const data = twoFactorSchema.parse(req.body)

  let challenge
  try {
    challenge = verifyChallenge(data.challenge)
  } catch {
    return res.status(401).json({ msg: "Etapa expirada, entre de novo" })
  }

  const user = await User.findById(challenge.sub)
  if (!user || user.banned || !user.twoFactorEnabled) {
    return res.status(401).json({ msg: "Etapa expirada, entre de novo" })
  }

  const locked = lockMessage(user)
  if (locked) return res.status(423).json({ msg: locked })

  if (!(await checkSecondFactor(user, data.code))) {
    await registerFailure(user)
    return res.status(401).json({ msg: "Código incorreto" })
  }

  await clearFailures(user)
  const token = await startSession(req, res, user.id, challenge.rem)
  return res.json({ token, user: publicUser(user) })
}

export const refresh = async (req: Request, res: Response) => {
  const cookie = req.cookies?.[COOKIE]

  if (!cookie) return res.status(401).json({ msg: "Sem sessão" })

  try {
    const payload = verifyRefresh(cookie)
    const session = await Session.findOne({ _id: payload.sid, userId: payload.sub })
    const user = session && (await User.findById(payload.sub))

    if (!session || !user || user.banned) {
      clearRefreshCookie(res)
      return res.status(401).json({ msg: "Sessão inválida" })
    }

    const token = await renewSession(res, session)
    return res.json({ token, user: publicUser(user) })
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) {
      clearRefreshCookie(res)
      return res.status(401).json({ msg: "Sessão expirada" })
    }
    throw err
  }
}

export const logout = async (req: Request, res: Response) => {
  const cookie = req.cookies?.[COOKIE]

  if (cookie) {
    try {
      const payload = verifyRefresh(cookie)
      await Session.deleteOne({ _id: payload.sid, userId: payload.sub })
    } catch {
      // cookie inválido, só limpa
    }
  }

  clearRefreshCookie(res)
  return res.json({ msg: "Sessão encerrada" })
}

export const me = async (req: Request, res: Response) => {
  const user = await User.findById((req as AuthedRequest).userId)

  if (!user) return res.status(401).json({ msg: "Usuário não encontrado" })

  return res.json({ user: publicUser(user) })
}

export const forgotPassword = async (req: Request, res: Response) => {
  const data = forgotSchema.parse(req.body)
  const user = await User.findOne({ email: data.email })

  if (user) {
    const { token, hash } = generateLinkToken()
    user.resetTokenHash = hash
    user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000)
    await user.save()
    sendLink("reset", user.email, token)
  }

  // mesma resposta exista o email ou não
  return res.json({ msg: "Se o email existir, o link de recuperação foi enviado" })
}

export const resetPassword = async (req: Request, res: Response) => {
  const data = resetSchema.parse(req.body)

  const user = await User.findOne({
    resetTokenHash: hashToken(data.token),
    resetTokenExpires: { $gt: new Date() },
  })

  if (!user) return res.status(400).json({ msg: "Link inválido ou expirado" })

  user.passwordHash = await bcrypt.hash(data.password, 12)
  user.resetTokenHash = undefined
  user.resetTokenExpires = undefined
  user.failedLogins = 0
  user.lockUntil = undefined
  await user.save()

  await Session.deleteMany({ userId: user.id })
  clearRefreshCookie(res)
  return res.json({ msg: "Senha atualizada" })
}

export const verifyEmail = async (req: Request, res: Response) => {
  const data = tokenSchema.parse(req.body)

  const user = await User.findOne({
    verifyTokenHash: hashToken(data.token),
    verifyTokenExpires: { $gt: new Date() },
  })

  if (!user) return res.status(400).json({ msg: "Link inválido ou expirado" })

  user.emailVerified = true
  user.verifyTokenHash = undefined
  user.verifyTokenExpires = undefined
  await user.save()

  return res.json({ msg: "Email confirmado" })
}

export const resendVerification = async (req: Request, res: Response) => {
  const user = await User.findById((req as AuthedRequest).userId)

  if (!user) return res.status(401).json({ msg: "Usuário não encontrado" })
  if (user.emailVerified) return res.status(400).json({ msg: "Email já confirmado" })

  await issueVerification(user)
  return res.json({ msg: "Link de confirmação enviado" })
}
