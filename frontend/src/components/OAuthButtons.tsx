import { useEffect, useState } from "react"
import { api } from "../lib/api"

const NAMES: Record<string, string> = { github: "GitHub", google: "Google" }

// só aparece se o backend tiver o provedor configurado
export const OAuthButtons = () => {
  const [providers, setProviders] = useState<string[]>([])

  useEffect(() => {
    api
      .get("/auth/oauth/providers")
      .then((d) => setProviders(d.providers))
      .catch(() => undefined)
  }, [])

  if (!providers.length) return null

  return (
    <div className="mt-6">
      <p className="font-pixel text-[9px] text-muted mb-4 text-center">OU ENTRE COM</p>
      <div className="grid gap-4">
        {providers.map((p) => (
          <a key={p} href={`/auth/oauth/${p}`} className="px-btn ghost sm py-4 text-center uppercase">
            {NAMES[p] ?? p}
          </a>
        ))}
      </div>
    </div>
  )
}
