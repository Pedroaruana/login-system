import { useSearchParams } from "react-router-dom"
import { AppFrame } from "../components/AppFrame"
import { Account } from "./profile/Account"
import { Danger } from "./profile/Danger"
import { Password } from "./profile/Password"
import { Sessions } from "./profile/Sessions"
import { TwoFactor } from "./profile/TwoFactor"

const TABS = [
  { id: "account", label: "CONTA", view: Account },
  { id: "password", label: "SENHA", view: Password },
  { id: "2fa", label: "2FA", view: TwoFactor },
  { id: "sessions", label: "SESSÕES", view: Sessions },
  { id: "danger", label: "EXCLUIR", view: Danger },
]

export const Profile = () => {
  const [params, setParams] = useSearchParams()
  const current = TABS.find((t) => t.id === params.get("tab")) ?? (TABS[0] as (typeof TABS)[number])
  const View = current.view

  return (
    <AppFrame>
      <div role="tablist" className="flex flex-wrap gap-x-5 gap-y-2 font-pixel text-[9px] mb-8">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={t.id === current.id}
            onClick={() => setParams({ tab: t.id })}
            className={`px-1 py-2 border-b-4 ${t.id === current.id ? "border-cyan text-cyan" : "border-transparent text-muted hover:text-ink"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <View />
    </AppFrame>
  )
}
