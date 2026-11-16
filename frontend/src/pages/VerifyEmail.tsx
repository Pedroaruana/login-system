import { useEffect, useRef, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import { api, ApiError } from "../lib/api"
import { feedback } from "../lib/feedback"
import { FormMessage } from "../components/Field"
import { Shell } from "../components/Shell"

export const VerifyEmail = () => {
  const [params] = useSearchParams()
  const { user, setUser } = useAuth()
  const token = params.get("token")
  const [state, setState] = useState<"loading" | "ok" | "error">(token ? "loading" : "error")
  const [msg, setMsg] = useState(token ? "" : "Link inválido")
  // o StrictMode roda o efeito duas vezes e o token só vale uma
  const sent = useRef(false)

  useEffect(() => {
    if (!token || sent.current) return
    sent.current = true

    api
      .post("/auth/verify-email", { token })
      .then(() => {
        feedback.success()
        setState("ok")
        if (user) setUser({ ...user, emailVerified: true })
      })
      .catch((err) => {
        feedback.error()
        setState("error")
        setMsg(err instanceof ApiError ? err.message : "Sem conexão com o servidor")
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  return (
    <Shell
      index="06"
      title="Confirmar email"
      footer={
        <Link to="/" className="text-muted underline underline-offset-4 hover:text-signal">
          Ir para o início
        </Link>
      }
    >
      {state === "loading" && <p className="text-muted">Verificando o link...</p>}
      {state === "ok" && <FormMessage tone="ok" text="Email confirmado." />}
      {state === "error" && <FormMessage tone="error" text={msg} />}
    </Shell>
  )
}
