import { useCallback, useEffect, useState } from "react"
import { api } from "../lib/api"
import { useSubmit } from "../lib/useSubmit"
import { AppFrame } from "../components/AppFrame"
import { FormMessage } from "../components/Field"

type Row = {
  id: string
  name: string
  email: string
  role: "user" | "admin"
  banned: boolean
  emailVerified: boolean
  twoFactorEnabled: boolean
}

type Page = { users: Row[]; total: number; pages: number }

export const Admin = () => {
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [data, setData] = useState<Page | null>(null)
  const form = useSubmit()

  // espera o usuário parar de digitar antes de buscar
  useEffect(() => {
    const id = setTimeout(() => {
      setQuery(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(id)
  }, [search])

  const load = useCallback(
    () =>
      form.run(async () => {
        setData(await api.get(`/auth/admin/users?search=${encodeURIComponent(query)}&page=${page}`))
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query, page]
  )

  useEffect(() => {
    load()
  }, [load])

  const patch = (id: string, body: Partial<Pick<Row, "role" | "banned">>) =>
    form.run(async () => {
      await api.patch(`/auth/admin/users/${id}`, body)
      setData((d) => d && { ...d, users: d.users.map((u) => (u.id === id ? { ...u, ...body } : u)) })
    })

  return (
    <AppFrame status="ADMIN">
      <p className="font-pixel text-[10px] text-cyan">&gt; USUÁRIOS {data && `(${data.total})`}</p>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="buscar por nome ou email"
        aria-label="Buscar usuários"
        className="mt-4 mb-6 w-full bg-[#05041a] border-4 border-rule px-3 py-2 text-2xl outline-none focus:border-signal placeholder:text-muted"
      />

      {form.error && <FormMessage tone="error" text={form.error} />}

      <ul className="border-4 border-rule bg-[#05041a]">
        {data?.users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b-4 border-rule last:border-b-0">
            <div className="min-w-0">
              <p className="truncate">
                {u.name}
                {u.role === "admin" && <span className="ml-3 font-pixel text-[8px] text-cyan">ADMIN</span>}
                {u.banned && <span className="ml-3 font-pixel text-[8px] text-amber">SUSPENSO</span>}
              </p>
              <p className="text-muted truncate">
                {u.email} · {u.emailVerified ? "confirmado" : "não confirmado"}
                {u.twoFactorEnabled && " · 2FA"}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => patch(u.id, { role: u.role === "admin" ? "user" : "admin" })}
                disabled={form.loading}
                className="px-btn ghost sm uppercase"
              >
                {u.role === "admin" ? "Rebaixar" : "Promover"}
              </button>
              <button
                onClick={() => patch(u.id, { banned: !u.banned })}
                disabled={form.loading}
                className={`px-btn sm uppercase ${u.banned ? "alt" : "warn"}`}
              >
                {u.banned ? "Liberar" : "Suspender"}
              </button>
            </div>
          </li>
        ))}
        {data && !data.users.length && <li className="px-4 py-3 text-muted">Nenhum usuário encontrado.</li>}
      </ul>

      {data && data.pages > 1 && (
        <div className="mt-6 flex items-center gap-4 font-pixel text-[9px]">
          <button onClick={() => setPage((p) => p - 1)} disabled={page <= 1} className="px-btn ghost sm">
            &lt;
          </button>
          <span>
            {page} / {data.pages}
          </span>
          <button onClick={() => setPage((p) => p + 1)} disabled={page >= data.pages} className="px-btn ghost sm">
            &gt;
          </button>
        </div>
      )}
    </AppFrame>
  )
}
