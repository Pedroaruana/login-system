import type { ReactNode } from "react"
import { NavLink } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"

const link = ({ isActive }: { isActive: boolean }) =>
  `px-1 py-2 border-b-4 ${isActive ? "border-signal text-signal" : "border-transparent text-muted hover:text-cyan"}`

export const AppFrame = ({ children, status = "AUTENTICADO" }: { children: ReactNode; status?: string }) => {
  const { user, logout } = useAuth()

  return (
    <main className="relative z-10 min-h-screen flex items-start sm:items-center justify-center px-4 sm:px-6 pt-8 sm:pt-14 pb-32">
      <div className="px-panel enter w-full max-w-3xl">
        <header className="flex flex-wrap justify-between items-center gap-x-6 gap-y-2 px-5 pt-3 border-b-4 border-rule font-pixel text-[9px]">
          <nav className="flex gap-5">
            <NavLink to="/" end className={link}>
              INÍCIO
            </NavLink>
            <NavLink to="/profile" className={link}>
              PERFIL
            </NavLink>
            {user?.role === "admin" && (
              <NavLink to="/admin" className={link}>
                ADMIN
              </NavLink>
            )}
          </nav>
          <div className="flex items-center gap-4 pb-2 sm:pb-0">
            <span className="text-lime hidden sm:inline">
              <span className="blink">&#9632;</span> {status}
            </span>
            <button onClick={logout} className="text-muted hover:text-signal underline underline-offset-4">
              SAIR
            </button>
          </div>
        </header>

        <div className="p-6 sm:p-8">{children}</div>
      </div>
    </main>
  )
}
