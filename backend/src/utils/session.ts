import type { CookieOptions, Request, Response } from "express"
import { env } from "../config/env"
import { Session } from "../models/Session"
import { signAccess, signRefresh } from "./tokens"

export const COOKIE = "refresh_token"

const DAY = 24 * 60 * 60 * 1000
const lifetime = (remember: boolean) => (remember ? 7 : 1) * DAY

const baseCookie: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.NODE_ENV === "production",
  path: "/auth",
}

export const setRefreshCookie = (res: Response, token: string, remember: boolean) =>
  // sem maxAge o cookie morre quando o navegador fecha
  res.cookie(COOKIE, token, remember ? { ...baseCookie, maxAge: lifetime(true) } : baseCookie)

export const clearRefreshCookie = (res: Response) => res.clearCookie(COOKIE, baseCookie)

export const startSession = async (req: Request, res: Response, userId: string, remember: boolean) => {
  const session = await Session.create({
    userId,
    remember,
    userAgent: (req.headers["user-agent"] ?? "").slice(0, 200),
    ip: req.ip ?? "",
    expiresAt: new Date(Date.now() + lifetime(remember)),
  })

  setRefreshCookie(res, signRefresh(userId, session.id, remember), remember)
  return signAccess(userId, session.id)
}

export const renewSession = async (res: Response, session: InstanceType<typeof Session>) => {
  session.lastUsed = new Date()
  session.expiresAt = new Date(Date.now() + lifetime(session.remember))
  await session.save()

  setRefreshCookie(res, signRefresh(session.userId.toString(), session.id, session.remember), session.remember)
  return signAccess(session.userId.toString(), session.id)
}
