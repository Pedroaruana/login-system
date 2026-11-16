import { useEffect, type ReactNode } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { AuthProvider, useAuth } from "./auth/AuthContext"
import { sfx } from "./lib/sound"
import { Boot } from "./components/Boot"
import { Hud } from "./components/Hud"
import { PixelCity } from "./components/PixelCity"
import { Admin } from "./pages/Admin"
import { Dashboard } from "./pages/Dashboard"
import { ForgotPassword } from "./pages/ForgotPassword"
import { Login } from "./pages/Login"
import { NotFound } from "./pages/NotFound"
import { Profile } from "./pages/Profile"
import { Register } from "./pages/Register"
import { ResetPassword } from "./pages/ResetPassword"
import { VerifyEmail } from "./pages/VerifyEmail"

type GateProps = { children: ReactNode; guest?: boolean; admin?: boolean }

const Gate = ({ children, guest = false, admin = false }: GateProps) => {
  const { user, loading } = useAuth()

  if (loading) return null
  if (guest) return user ? <Navigate to="/" replace /> : children
  if (!user) return <Navigate to="/login" replace />
  if (admin && user.role !== "admin") return <Navigate to="/" replace />
  return children
}

const App = () => {
  // som de clique em qualquer botão ou link
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const el = (e.target as Element).closest("button, a")
      if (el && !(el as HTMLButtonElement).disabled) sfx.click()
    }
    document.addEventListener("pointerdown", onDown)
    return () => document.removeEventListener("pointerdown", onDown)
  }, [])

  return (
    <BrowserRouter>
      <AuthProvider>
        <PixelCity />
        <Hud />
        <Boot />
        <Routes>
          <Route path="/" element={<Gate><Dashboard /></Gate>} />
          <Route path="/profile" element={<Gate><Profile /></Gate>} />
          <Route path="/admin" element={<Gate admin><Admin /></Gate>} />
          <Route path="/login" element={<Gate guest><Login /></Gate>} />
          <Route path="/register" element={<Gate guest><Register /></Gate>} />
          <Route path="/forgot-password" element={<Gate guest><ForgotPassword /></Gate>} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
