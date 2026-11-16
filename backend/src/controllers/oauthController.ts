import type { Request, Response } from "express"
import { randomBytes } from "node:crypto"
import { env } from "../config/env"
import { User } from "../models/User"
import { startSession } from "../utils/session"
import { signChallenge } from "../utils/tokens"
import { roleFor } from "../utils/user"

type Profile = { id: string; email: string; name: string }

type Provider = {
  authUrl: string
  tokenUrl: string
  scope: string
  clientId?: string
  clientSecret?: string
  profile: (accessToken: string) => Promise<Profile | null>
}

const STATE_COOKIE = "oauth_state"

const getJson = async (url: string, token: string) => {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "User-Agent": "login-system" },
  })
  if (!res.ok) throw new Error(`${url} respondeu ${res.status}`)
  return res.json() as Promise<Record<string, unknown>>
}

const providers: Record<string, Provider> = {
  github: {
    authUrl: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    scope: "read:user user:email",
    clientId: env.GITHUB_CLIENT_ID,
    clientSecret: env.GITHUB_CLIENT_SECRET,
    profile: async (token) => {
      const user = await getJson("https://api.github.com/user", token)
      const emails = (await getJson("https://api.github.com/user/emails", token)) as unknown as {
        email: string
        primary: boolean
        verified: boolean
      }[]
      const primary = emails.find((e) => e.primary && e.verified)
      if (!primary) return null
      return {
        id: String(user.id),
        email: primary.email.toLowerCase(),
        name: String(user.name ?? user.login ?? primary.email.split("@")[0]),
      }
    },
  },
  google: {
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scope: "openid email profile",
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    profile: async (token) => {
      const user = await getJson("https://openidconnect.googleapis.com/v1/userinfo", token)
      if (!user.email_verified || typeof user.email !== "string") return null
      return {
        id: String(user.sub),
        email: user.email.toLowerCase(),
        name: String(user.name ?? user.email.split("@")[0]),
      }
    },
  },
}

const enabled = (key: string) => {
  const p = providers[key]
  return p?.clientId && p.clientSecret ? p : null
}

const redirectUri = (key: string) => `${env.API_URL}/auth/oauth/${key}/callback`
const fail = (res: Response, code: string) => res.redirect(`${env.CLIENT_URL}/login#error=${code}`)

export const listProviders = (_req: Request, res: Response) =>
  res.json({ providers: Object.keys(providers).filter((k) => enabled(k)) })

export const start = (req: Request, res: Response) => {
  const key = String(req.params.provider)
  const provider = enabled(key)
  if (!provider) return res.status(404).json({ msg: "Provedor não configurado" })

  const state = randomBytes(16).toString("hex")
  res.cookie(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/auth",
    maxAge: 10 * 60 * 1000,
  })

  const url = new URL(provider.authUrl)
  url.search = new URLSearchParams({
    client_id: provider.clientId as string,
    redirect_uri: redirectUri(key),
    scope: provider.scope,
    response_type: "code",
    state,
  }).toString()

  return res.redirect(url.toString())
}

export const callback = async (req: Request, res: Response) => {
  const key = String(req.params.provider)
  const provider = enabled(key)
  if (!provider) return res.status(404).json({ msg: "Provedor não configurado" })

  const { code, state } = req.query
  const saved = req.cookies?.[STATE_COOKIE]
  res.clearCookie(STATE_COOKIE, { path: "/auth" })

  if (typeof code !== "string" || !saved || state !== saved) return fail(res, "state")

  try {
    const tokenRes = await fetch(provider.tokenUrl, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: provider.clientId as string,
        client_secret: provider.clientSecret as string,
        code,
        redirect_uri: redirectUri(key),
        grant_type: "authorization_code",
      }),
    })
    const { access_token: accessToken } = (await tokenRes.json()) as { access_token?: string }
    if (!accessToken) return fail(res, "token")

    const profile = await provider.profile(accessToken)
    if (!profile) return fail(res, "email")

    let user = await User.findOne({ providers: { $elemMatch: { name: key, id: profile.id } } })

    if (!user) {
      user = await User.findOne({ email: profile.email })

      if (user) {
        user.providers.push({ name: key, id: profile.id })
        user.emailVerified = true
        await user.save()
      } else {
        user = await User.create({
          name: profile.name.slice(0, 80),
          email: profile.email,
          role: roleFor(profile.email),
          emailVerified: true,
          providers: [{ name: key, id: profile.id }],
        })
      }
    }

    if (user.banned) return fail(res, "banned")

    if (user.twoFactorEnabled) {
      return res.redirect(`${env.CLIENT_URL}/login#challenge=${signChallenge(user.id, true)}`)
    }

    await startSession(req, res, user.id, true)
    return res.redirect(`${env.CLIENT_URL}/`)
  } catch (err) {
    console.error("falha no login social:", err)
    return fail(res, "oauth")
  }
}
