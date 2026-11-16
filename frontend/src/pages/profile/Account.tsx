import { useState, type FormEvent } from "react"
import { useAuth } from "../../auth/AuthContext"
import { api } from "../../lib/api"
import { feedback } from "../../lib/feedback"
import { useSubmit } from "../../lib/useSubmit"
import { Field, FormMessage, Submit } from "../../components/Field"

export const Account = () => {
  const { user, setUser } = useAuth()
  const [name, setName] = useState(user?.name ?? "")
  const [email, setEmail] = useState(user?.email ?? "")
  const [confirm, setConfirm] = useState("")
  const [saved, setSaved] = useState("")
  const form = useSubmit()

  if (!user) return null

  const emailChanged = email.trim().toLowerCase() !== user.email

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSaved("")
    return form.run(async () => {
      const body: Record<string, string> = { name }
      if (emailChanged) {
        body.email = email
        body.password = confirm
      }
      const d = await api.patch("/auth/profile", body)
      setUser(d.user)
      setConfirm("")
      feedback.success()
      setSaved(emailChanged ? "Salvo. Enviamos um link para confirmar o novo email." : "Dados salvos.")
    })
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-md">
      {saved && <FormMessage tone="ok" text={saved} />}
      {form.error && <FormMessage tone="error" text={form.error} />}
      <Field label="Nome" name="name" value={name} onChange={(e) => setName(e.target.value)} error={form.fields.name?.[0]} />
      <Field label="Email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={form.fields.email?.[0]} />
      {emailChanged && (
        <Field
          label={user.hasPassword ? "Senha atual" : "Digite o email atual"}
          name="confirm"
          type={user.hasPassword ? "password" : "text"}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      )}
      {user.providers.length > 0 && (
        <p className="mb-6 text-muted">Conectado com: {user.providers.join(", ")}</p>
      )}
      <Submit loading={form.loading}>Salvar</Submit>
    </form>
  )
}
