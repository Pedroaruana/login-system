import { useState, type FormEvent } from "react"
import { useAuth } from "../../auth/AuthContext"
import { api, setAccessToken } from "../../lib/api"
import { useSubmit } from "../../lib/useSubmit"
import { Field, FormMessage, Submit } from "../../components/Field"

export const Danger = () => {
  const { user, logout } = useAuth()
  const [value, setValue] = useState("")
  const form = useSubmit()

  if (!user) return null

  const submit = (e: FormEvent) => {
    e.preventDefault()
    return form.run(async () => {
      await api.delete("/auth/account", user.hasPassword ? { password: value } : { confirm: value })
      setAccessToken(null)
      // a conta já foi removida, o logout só limpa o estado local
      await logout()
    })
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-md">
      <p className="mb-6 text-amber">
        Isso apaga a conta e encerra todas as sessões. Não dá para desfazer.
      </p>
      {form.error && <FormMessage tone="error" text={form.error} />}
      <Field
        label={user.hasPassword ? "Confirme com a senha" : "Digite seu email para confirmar"}
        name="confirm"
        type={user.hasPassword ? "password" : "text"}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <Submit loading={form.loading} variant="warn">
        Excluir minha conta
      </Submit>
    </form>
  )
}
