import { useState, type ChangeEvent, type FormEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import { feedback } from "../lib/feedback"
import { Invalid, useSubmit } from "../lib/useSubmit"
import { Field, FormMessage, Submit } from "../components/Field"
import { OAuthButtons } from "../components/OAuthButtons"
import { Shell } from "../components/Shell"
import { Strength } from "../components/Strength"

export const Register = () => {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState({ name: "", email: "", password: "", confirm: "" })
  const form = useSubmit()

  const set = (key: keyof typeof data) => (e: ChangeEvent<HTMLInputElement>) =>
    setData((d) => ({ ...d, [key]: e.target.value }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    return form.run(async () => {
      if (data.password !== data.confirm) {
        throw new Invalid({ confirm: ["As senhas não coincidem"] })
      }
      await register(data.name, data.email, data.password)
      feedback.success()
      navigate("/", { replace: true })
    })
  }

  return (
    <Shell
      index="03"
      title="Criar conta"
      lead="Mínimo de 8 caracteres, com letras e números."
      footer={
        <p className="text-muted">
          Já tem conta?{" "}
          <Link to="/login" className="text-ink underline underline-offset-4 hover:text-signal">
            Entrar
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} noValidate>
        {form.error && <FormMessage tone="error" text={form.error} />}
        <Field label="Nome" name="name" autoComplete="name" value={data.name} onChange={set("name")} error={form.fields.name?.[0]} required />
        <Field label="Email" name="email" type="email" autoComplete="email" value={data.email} onChange={set("email")} error={form.fields.email?.[0]} required />
        <Field label="Senha" name="password" type="password" autoComplete="new-password" value={data.password} onChange={set("password")} error={form.fields.password?.[0]} required />
        <Strength value={data.password} />
        <Field label="Repita a senha" name="confirm" type="password" autoComplete="new-password" value={data.confirm} onChange={set("confirm")} error={form.fields.confirm?.[0]} required />
        <Submit loading={form.loading}>Criar conta</Submit>
      </form>
      <OAuthButtons />
    </Shell>
  )
}
