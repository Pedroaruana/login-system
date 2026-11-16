import { Link } from "react-router-dom"
import { Shell } from "../components/Shell"

export const NotFound = () => (
  <Shell
    index="404"
    title="Sinal perdido"
    lead="Essa rota não existe nesta cidade."
    footer={
      <Link to="/" className="text-ink underline underline-offset-4 hover:text-signal">
        Voltar ao início
      </Link>
    }
  >
    <p className="font-pixel text-5xl text-signal text-center py-4" style={{ textShadow: "4px 0 0 #25f4ee" }}>
      404
    </p>
  </Shell>
)
