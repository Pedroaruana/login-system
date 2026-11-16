import type { NextFunction, Request, Response } from "express"
import { Session } from "../models/Session"
import { User } from "../models/User"
import { verifyAccess } from "../utils/tokens"

export type AuthedRequest = Request & { userId: string; sid: string }

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization

  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ msg: "Token ausente" })
  }

  let payload
  try {
    payload = verifyAccess(header.slice(7))
  } catch {
    return res.status(401).json({ msg: "Token inválido ou expirado" })
  }

  // a sessão pode ter sido encerrada em outro dispositivo
  if (!(await Session.exists({ _id: payload.sid, userId: payload.sub }))) {
    return res.status(401).json({ msg: "Sessão encerrada" })
  }

  const authed = req as AuthedRequest
  authed.userId = payload.sub
  authed.sid = payload.sid
  next()
}

export const requireAdmin = async (req: Request, res: Response, next: NextFunction) => {
  const user = await User.findById((req as AuthedRequest).userId)

  if (!user || user.banned || user.role !== "admin") {
    return res.status(403).json({ msg: "Acesso restrito a administradores" })
  }

  next()
}
