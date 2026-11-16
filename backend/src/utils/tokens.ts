import jwt from "jsonwebtoken"
import { createHash, randomBytes } from "node:crypto"
import { env } from "../config/env"

type Typed<T> = T & { typ: "access" | "refresh" | "2fa" }

export type AccessPayload = Typed<{ sub: string; sid: string }>
export type RefreshPayload = Typed<{ sub: string; sid: string }>
export type ChallengePayload = Typed<{ sub: string; rem: boolean }>

const check = <T extends { typ: string }>(payload: T, typ: T["typ"]) => {
  if (payload.typ !== typ) throw new jwt.JsonWebTokenError("tipo de token errado")
  return payload
}

export const signAccess = (userId: string, sid: string) =>
  jwt.sign({ sub: userId, sid, typ: "access" }, env.JWT_ACCESS_SECRET, { expiresIn: "15m" })

export const signRefresh = (userId: string, sid: string, remember: boolean) =>
  jwt.sign({ sub: userId, sid, typ: "refresh" }, env.JWT_REFRESH_SECRET, { expiresIn: remember ? "7d" : "1d" })

export const signChallenge = (userId: string, remember: boolean) =>
  jwt.sign({ sub: userId, rem: remember, typ: "2fa" }, env.JWT_ACCESS_SECRET, { expiresIn: "5m" })

export const verifyAccess = (token: string) =>
  check(jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessPayload, "access")

export const verifyRefresh = (token: string) =>
  check(jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshPayload, "refresh")

export const verifyChallenge = (token: string) =>
  check(jwt.verify(token, env.JWT_ACCESS_SECRET) as ChallengePayload, "2fa")

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex")

export const generateLinkToken = () => {
  const token = randomBytes(32).toString("hex")
  return { token, hash: hashToken(token) }
}
