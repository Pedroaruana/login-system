import { useState, type FormEvent } from "react"
import { useAuth } from "../../auth/AuthContext"
import { api } from "../../lib/api"
import { feedback } from "../../lib/feedback"
import { Invalid, useSubmit } from "../../lib/useSubmit"
import { Field, FormMessage, Submit } from "../../components/Field"
import { Strength } from "../../components/Strength"

export const Password = () => {
  const { user, setUser } = useAuth()
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [confirm, setConfirm] = useState("")
  const [saved, setSaved] = useState("")
  const form = useSubmit()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSaved("")
    return form.run(async () => {
      if (next !== confirm) throw new Invalid({ confirm: ["As senhas não coincidem"] })
      await api.post("/auth/password", { currentPassword: current || undefined, newPassword: next })
      if (user) setUser({ ...user, hasPassword: true })
      setCurrent("")
      setNext("")
      setConfirm("")
      feedback.success()
      setSaved("Senha alterada. Os outros dispositivos foram desconectados.")
    })
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-md">
      {saved && <FormMessage tone="ok" text={saved} />}
      {form.error && <FormMessage tone="error" text={form.error} />}
      {user?.hasPassword ? (
        <Field label="Senha atual" name="current" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      ) : (
        <p className="mb-6 text-muted">Sua conta entra por login social e ainda não tem senha. Defina uma abaixo.</p>
      )}
      <Field label="Nova senha" name="next" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} error={form.fields.newPassword?.[0]} />
      <Strength value={next} />
      <Field label="Repita a nova senha" name="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={form.fields.confirm?.[0]} />
      <Submit loading={form.loading}>Alterar senha</Submit>
    </form>
  )
}
