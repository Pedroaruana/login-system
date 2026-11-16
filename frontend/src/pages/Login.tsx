import { useEffect, useState, type FormEvent } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import { feedback } from "../lib/feedback"
import { useSubmit } from "../lib/useSubmit"
import { Check, Field, FormMessage, Submit } from "../components/Field"
import { OAuthButtons } from "../components/OAuthButtons"
import { Shell } from "../components/Shell"

const OAUTH_ERRORS: Record<string, string> = {
  banned: "Esta conta está suspensa",
  email: "O provedor não informou um email verificado",
  state: "A tentativa de login expirou, tente de novo",
}

const readHash = () => {
  const params = new URLSearchParams(window.location.hash.slice(1))
  return { challenge: params.get("challenge"), error: params.get("error") }
}

export const Login = () => {
  const { login, verifyTwoFactor } = useAuth()
  const navigate = useNavigate()
  const notice = (useLocation().state as { notice?: string } | null)?.notice

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [remember, setRemember] = useState(false)
  const [challenge, setChallenge] = useState<string | null>(null)
  const [code, setCode] = useState("")
  const form = useSubmit()

  // o login social volta para cá com o resultado no hash da URL
  useEffect(() => {
    const { challenge: c, error } = readHash()
    if (!c && !error) return
    if (c) setChallenge(c)
    if (error) form.setError(OAUTH_ERRORS[error] ?? "Não foi possível entrar com esse provedor")
    history.replaceState(null, "", window.location.pathname)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const done = () => {
    feedback.success()
    navigate("/", { replace: true })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    return form.run(async () => {
      const result = await login(email, password, remember)
      if (result) setChallenge(result.challenge)
      else done()
    })
  }

  const submitCode = (e: FormEvent) => {
    e.preventDefault()
    return form.run(async () => {
      await verifyTwoFactor(challenge as string, code)
      done()
    })
  }

  if (challenge) {
    return (
      <Shell
        index="02"
        title="Segundo fator"
        lead="Digite o código de 6 dígitos do app autenticador, ou um código de recuperação."
        footer={
          <button onClick={() => setChallenge(null)} className="text-muted underline underline-offset-4 hover:text-signal">
            Voltar
          </button>
        }
      >
        <form onSubmit={submitCode} noValidate>
          {form.error && <FormMessage tone="error" text={form.error} />}
          <Field label="Código" name="code" autoComplete="one-time-code" autoFocus value={code} onChange={(e) => setCode(e.target.value)} required />
          <Submit loading={form.loading}>Confirmar</Submit>
        </form>
      </Shell>
    )
  }

  return (
    <Shell
      index="01"
      title="Entrar"
      footer={
        <p className="text-muted">
          Sem conta?{" "}
          <Link to="/register" className="text-ink underline underline-offset-4 hover:text-signal">
            Cadastre-se
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} noValidate>
        {notice && <FormMessage tone="ok" text={notice} />}
        {form.error && <FormMessage tone="error" text={form.error} />}
        <Field label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Field label="Senha" name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <div className="mb-8 -mt-2 flex justify-between items-center gap-4">
          <Check label="Lembrar de mim" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <Link to="/forgot-password" className="text-muted underline underline-offset-4 hover:text-signal">
            Esqueci a senha
          </Link>
        </div>
        <Submit loading={form.loading}>Entrar</Submit>
      </form>
      <OAuthButtons />
    </Shell>
  )
}
