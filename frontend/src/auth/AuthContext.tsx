import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { api, refreshSession, setAccessToken, type Session, type User } from "../lib/api"

export type LoginResult = { twoFactor: true; challenge: string } | null

type AuthState = {
  user: User | null
  loading: boolean
  login: (email: string, password: string, remember: boolean) => Promise<LoginResult>
  verifyTwoFactor: (challenge: string, code: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: User) => void
}

const AuthContext = createContext<AuthState | null>(null)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  // restaura a sessão pelo cookie de refresh
  useEffect(() => {
    refreshSession().then((s) => {
      setUser(s?.user ?? null)
      setLoading(false)
    })
  }, [])

  const start = (s: Session) => {
    setAccessToken(s.token)
    setUser(s.user)
  }

  const login = useCallback(async (email: string, password: string, remember: boolean): Promise<LoginResult> => {
    const data = await api.post("/auth/login", { email, password, remember })
    if (data.twoFactor) return { twoFactor: true, challenge: data.challenge }
    start(data)
    return null
  }, [])

  const verifyTwoFactor = useCallback(async (challenge: string, code: string) => {
    start(await api.post("/auth/2fa/login", { challenge, code }))
  }, [])

  const register = useCallback(async (name: string, email: string, password: string) => {
    start(await api.post("/auth/register", { name, email, password }))
  }, [])

  const logout = useCallback(async () => {
    await api.post("/auth/logout").catch(() => undefined)
    setAccessToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, verifyTwoFactor, register, logout, setUser }),
    [user, loading, login, verifyTwoFactor, register, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth fora do AuthProvider")
  return ctx
}
