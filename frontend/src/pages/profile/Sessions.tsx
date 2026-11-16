import { useCallback, useEffect, useState } from "react"
import { api } from "../../lib/api"
import { describeUA } from "../../lib/ua"
import { useSubmit } from "../../lib/useSubmit"
import { FormMessage } from "../../components/Field"

type Item = { id: string; userAgent: string; ip: string; remember: boolean; lastUsed: string; current: boolean }

const when = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })

export const Sessions = () => {
  const [items, setItems] = useState<Item[] | null>(null)
  const form = useSubmit()

  const load = useCallback(
    () =>
      form.run(async () => {
        setItems((await api.get("/auth/sessions")).sessions)
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  useEffect(() => {
    load()
  }, [load])

  const revoke = (id: string) =>
    form.run(async () => {
      await api.delete(`/auth/sessions/${id}`)
      setItems((list) => list?.filter((s) => s.id !== id) ?? null)
    })

  const revokeOthers = () =>
    form.run(async () => {
      await api.delete("/auth/sessions")
      setItems((list) => list?.filter((s) => s.current) ?? null)
    })

  const others = items?.filter((s) => !s.current).length ?? 0

  return (
    <div>
      {form.error && <FormMessage tone="error" text={form.error} />}
      {!items && !form.error && <p className="text-muted">Carregando...</p>}

      <ul className="border-4 border-rule bg-[#05041a]">
        {items?.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b-4 border-rule last:border-b-0">
            <div>
              <p>
                {describeUA(s.userAgent)}
                {s.current && <span className="ml-3 font-pixel text-[8px] text-lime">ESTA SESSÃO</span>}
              </p>
              <p className="text-muted">
                {s.ip || "ip desconhecido"} · último uso {when(s.lastUsed)}
                {s.remember && " · lembrada"}
              </p>
            </div>
            {!s.current && (
              <button onClick={() => revoke(s.id)} disabled={form.loading} className="px-btn warn sm uppercase">
                Encerrar
              </button>
            )}
          </li>
        ))}
      </ul>

      {others > 0 && (
        <button onClick={revokeOthers} disabled={form.loading} className="px-btn ghost sm mt-6 uppercase">
          Encerrar todas as outras
        </button>
      )}
    </div>
  )
}
