import { useState, type FormEvent } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { api } from "../lib/api"
import { feedback } from "../lib/feedback"
import { Invalid, useSubmit } from "../lib/useSubmit"
import { Field, FormMessage, Submit } from "../components/Field"
import { Shell } from "../components/Shell"
import { Strength } from "../components/Strength"

export const ResetPassword = () => {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get("token") ?? ""

  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const form = useSubmit()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    return form.run(async () => {
      if (password !== confirm) {
        throw new Invalid({ confirm: ["As senhas não coincidem"] })
      }
      await api.post("/auth/reset-password", { token, password })
      feedback.success()
      navigate("/login", { replace: true, state: { notice: "Senha atualizada. Entre com a nova senha." } })
    })
  }

  return (
    <Shell
      index="05"
      title="Nova senha"
      footer={
        <Link to="/login" className="text-muted underline underline-offset-4 hover:text-signal">
          Voltar ao login
        </Link>
      }
    >
      {!token ? (
        <FormMessage tone="error" text="Link inválido. Peça um novo na tela de recuperação." />
      ) : (
        <form onSubmit={submit} noValidate>
          {form.error && <FormMessage tone="error" text={form.error} />}
          <Field label="Nova senha" name="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={form.fields.password?.[0]} required />
          <Strength value={password} />
          <Field label="Repita a senha" name="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={form.fields.confirm?.[0]} required />
          <Submit loading={form.loading}>Salvar senha</Submit>
        </form>
      )}
    </Shell>
  )
}
