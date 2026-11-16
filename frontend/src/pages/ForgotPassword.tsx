import { useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { api } from "../lib/api"
import { feedback } from "../lib/feedback"
import { useSubmit } from "../lib/useSubmit"
import { Field, FormMessage, Submit } from "../components/Field"
import { Shell } from "../components/Shell"

export const ForgotPassword = () => {
  const [email, setEmail] = useState("")
  const [done, setDone] = useState("")
  const form = useSubmit()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    return form.run(async () => {
      const data = await api.post("/auth/forgot-password", { email })
      feedback.success()
      setDone(data.msg)
    })
  }

  return (
    <Shell
      index="04"
      title="Recuperar senha"
      lead="Informe o email da conta. O link vale por 30 minutos."
      footer={
        <Link to="/login" className="text-muted underline underline-offset-4 hover:text-signal">
          Voltar ao login
        </Link>
      }
    >
      <form onSubmit={submit} noValidate>
        {done && <FormMessage tone="ok" text={done} />}
        {form.error && <FormMessage tone="error" text={form.error} />}
        <Field label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={form.fields.email?.[0]} required />
        <Submit loading={form.loading}>Enviar link</Submit>
      </form>
    </Shell>
  )
}
