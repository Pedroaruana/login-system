import { useState, type FormEvent } from "react"
import { useAuth } from "../../auth/AuthContext"
import { api } from "../../lib/api"
import { feedback } from "../../lib/feedback"
import { useSubmit } from "../../lib/useSubmit"
import { Field, FormMessage, Submit } from "../../components/Field"
import { PixelQR } from "../../components/PixelQR"

type Setup = { secret: string; uri: string }

export const TwoFactor = () => {
  const { user, setUser } = useAuth()
  const [setup, setSetup] = useState<Setup | null>(null)
  const [codes, setCodes] = useState<string[] | null>(null)
  const [code, setCode] = useState("")
  const [password, setPassword] = useState("")
  const form = useSubmit()

  if (!user) return null

  const start = () =>
    form.run(async () => {
      setSetup(await api.post("/auth/2fa/setup"))
    })

  const enable = (e: FormEvent) => {
    e.preventDefault()
    return form.run(async () => {
      const d = await api.post("/auth/2fa/enable", { code })
      setUser(d.user)
      setCodes(d.recoveryCodes)
      setSetup(null)
      setCode("")
      feedback.success()
    })
  }

  const disable = (e: FormEvent) => {
    e.preventDefault()
    return form.run(async () => {
      const d = await api.post("/auth/2fa/disable", { password: password || undefined, code })
      setUser(d.user)
      setCode("")
      setPassword("")
      feedback.success()
    })
  }

  if (codes) {
    return (
      <div className="max-w-md">
        <FormMessage tone="ok" text="2FA ativado." />
        <p className="mb-4">
          Guarde estes códigos de recuperação em um lugar seguro. Cada um funciona uma vez e eles não serão mostrados de novo.
        </p>
        <ul className="grid grid-cols-2 gap-2 border-4 border-rule bg-[#05041a] p-4 mb-6 font-mono">
          {codes.map((c) => (
            <li key={c} className="text-cyan">
              {c}
            </li>
          ))}
        </ul>
        <div className="flex gap-4">
          <button onClick={() => navigator.clipboard?.writeText(codes.join("\n"))} className="px-btn alt sm uppercase">
            Copiar
          </button>
          <button onClick={() => setCodes(null)} className="px-btn sm uppercase">
            Guardei
          </button>
        </div>
      </div>
    )
  }

  if (user.twoFactorEnabled) {
    return (
      <form onSubmit={disable} noValidate className="max-w-md">
        <p className="mb-6">
          <span className="text-lime">2FA ativo.</span> Para desligar, confirme com a senha e um código do app.
        </p>
        {form.error && <FormMessage tone="error" text={form.error} />}
        {user.hasPassword && (
          <Field label="Senha" name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        )}
        {!user.hasPassword && (
          <Field label="Digite seu email" name="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        )}
        <Field label="Código" name="code" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
        <Submit loading={form.loading} variant="warn">
          Desligar 2FA
        </Submit>
      </form>
    )
  }

  if (!setup) {
    return (
      <div className="max-w-md">
        <p className="mb-6">
          Adicione uma segunda etapa no login com um app autenticador (Google Authenticator, Authy, 1Password).
        </p>
        {form.error && <FormMessage tone="error" text={form.error} />}
        <button onClick={start} disabled={form.loading} className="px-btn w-full py-4 uppercase">
          Configurar 2FA
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={enable} noValidate className="max-w-md">
      <p className="mb-4">Escaneie o QR code no app e digite o código de 6 dígitos que ele mostrar.</p>
      <div className="mb-4 flex justify-center">
        <PixelQR value={setup.uri} />
      </div>
      <p className="mb-6 text-muted break-all">
        Ou digite a chave: <span className="text-ink">{setup.secret}</span>
      </p>
      {form.error && <FormMessage tone="error" text={form.error} />}
      <Field label="Código" name="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
      <Submit loading={form.loading}>Ativar</Submit>
    </form>
  )
}
