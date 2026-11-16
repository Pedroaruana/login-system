import { useEffect, useState } from "react"

const LINES = ["link seguro ............. ok", "carregando a cidade ..... ok", "sessão anterior .......... verificando"]
const KEY = "boot-seen"

const seen = () => {
  try {
    return sessionStorage.getItem(KEY) === "1"
  } catch {
    return false
  }
}

// tela de boot, só na primeira visita da aba. Qualquer tecla ou clique pula
export const Boot = () => {
  const skip = seen() || window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const [shown, setShown] = useState(0)
  const [done, setDone] = useState(skip)

  useEffect(() => {
    if (done) return

    const finish = () => {
      try {
        sessionStorage.setItem(KEY, "1")
      } catch {
        // ignora
      }
      setDone(true)
    }

    const id = window.setInterval(() => {
      setShown((n) => {
        if (n >= LINES.length) {
          clearInterval(id)
          window.setTimeout(finish, 350)
        }
        return n + 1
      })
    }, 320)

    window.addEventListener("keydown", finish)
    window.addEventListener("pointerdown", finish)
    return () => {
      clearInterval(id)
      window.removeEventListener("keydown", finish)
      window.removeEventListener("pointerdown", finish)
    }
  }, [done])

  if (done) return null

  return (
    <div className="fixed inset-0 z-50 bg-paper flex items-center justify-center px-8" role="status" aria-label="Carregando">
      <div className="text-lime text-2xl w-full max-w-md">
        <p className="font-pixel text-[11px] text-cyan mb-6">LOGIN SYSTEM</p>
        {LINES.slice(0, shown).map((l) => (
          <p key={l}>&gt; {l}</p>
        ))}
        <p className="blink mt-1">&#9608;</p>
        <p className="mt-8 text-muted text-lg">toque ou pressione uma tecla para pular</p>
      </div>
    </div>
  )
}
