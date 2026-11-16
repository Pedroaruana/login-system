const API = import.meta.env.VITE_API_URL ?? ""

export type User = {
  id: string
  name: string
  email: string
  role: "user" | "admin"
  emailVerified: boolean
  twoFactorEnabled: boolean
  hasPassword: boolean
  providers: string[]
  createdAt: string
}

export type Session = { token: string; user: User }

export class ApiError extends Error {
  status: number
  fields: Record<string, string[]>

  constructor(status: number, msg: string, fields: Record<string, string[]> = {}) {
    super(msg)
    this.status = status
    this.fields = fields
  }
}

let accessToken: string | null = null
let refreshing: Promise<Session | null> | null = null

export const setAccessToken = (token: string | null) => {
  accessToken = token
}

const raw = async (method: string, path: string, body?: unknown) => {
  const res = await fetch(API + path, {
    method,
    credentials: "include",
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new ApiError(res.status, data.msg ?? "Erro inesperado", data.errors)
  }

  return data
}

// uma chamada de refresh por vez, mesmo com várias requisições expirando juntas
export const refreshSession = () => {
  refreshing ??= raw("POST", "/auth/refresh")
    .then((s: Session) => {
      accessToken = s.token
      return s
    })
    .catch(() => {
      accessToken = null
      return null
    })
    .finally(() => {
      refreshing = null
    })

  return refreshing
}

// se o access token venceu, renova uma vez e repete a chamada
const call = async (method: string, path: string, body?: unknown) => {
  const hadToken = accessToken !== null

  try {
    return await raw(method, path, body)
  } catch (err) {
    if (hadToken && err instanceof ApiError && err.status === 401 && (await refreshSession())) {
      return raw(method, path, body)
    }
    throw err
  }
}

export const api = {
  get: (path: string) => call("GET", path),
  post: (path: string, body?: unknown) => call("POST", path, body),
  patch: (path: string, body?: unknown) => call("PATCH", path, body),
  delete: (path: string, body?: unknown) => call("DELETE", path, body),
}
