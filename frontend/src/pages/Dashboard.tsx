import { Link } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import { api } from "../lib/api"
import { feedback } from "../lib/feedback"
import { useSubmit } from "../lib/useSubmit"
import { AppFrame } from "../components/AppFrame"
import { FormMessage } from "../components/Field"
import { Type } from "../components/Type"
import { useState } from "react"

const fmt = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" })

export const Dashboard = () => {
  const { user } = useAuth()
  const [sent, setSent] = useState("")
  const form = useSubmit()

  if (!user) return null

  const resend = () =>
    form.run(async () => {
      const d = await api.post("/auth/resend-verification")
      feedback.success()
      setSent(d.msg)
    })

  const rows: [string, React.ReactNode][] = [
    ["EMAIL", user.email],
    ["PAPEL", user.role === "admin" ? "administrador" : "usuário"],
    [
      "2FA",
      user.twoFactorEnabled ? (
        <span className="text-lime">ativo</span>
      ) : (
        <>
          <span className="text-amber">desligado</span>{" "}
          <Link to="/profile?tab=2fa" className="underline underline-offset-4 text-muted hover:text-signal">
            ativar
          </Link>
        </>
      ),
    ],
    ["CONTA DESDE", fmt(user.createdAt)],
  ]

  return (
    <AppFrame>
      <p className="font-pixel text-[10px] text-cyan">&gt; USUÁRIO CONECTADO</p>
      <h1 className="neon-title mt-4 text-xl sm:text-3xl leading-relaxed break-words">
        <Type text={`OLÁ, ${(user.name.split(" ")[0] ?? "").toUpperCase()}`} />
      </h1>

      {!user.emailVerified && (
        <div className="mt-8">
          {sent ? (
            <FormMessage tone="ok" text={sent} />
          ) : (
            <div className="border-4 border-amber px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-amber">Seu email ainda não foi confirmado.</p>
              <button onClick={resend} disabled={form.loading} className="px-btn warn sm uppercase">
                Reenviar link
              </button>
            </div>
          )}
          {form.error && <p className="mt-3 text-amber">{form.error}</p>}
        </div>
      )}

      <dl className="mt-8 border-4 border-rule bg-[#05041a]">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-3 px-4 py-3 border-b-4 border-rule last:border-b-0">
            <dt className="font-pixel text-[9px] text-muted pt-1.5">{k}</dt>
            <dd className="break-all">{v}</dd>
          </div>
        ))}
      </dl>
    </AppFrame>
  )
}
