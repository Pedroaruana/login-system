import { env } from "../config/env"

type Kind = "reset" | "verify"

const paths: Record<Kind, string> = {
  reset: "/reset-password",
  verify: "/verify-email",
}

// ainda não existe provedor de email: o link sai no console do servidor
export const sendLink = (kind: Kind, to: string, token: string) => {
  console.log(`[email:${kind}] ${to} ${env.CLIENT_URL}${paths[kind]}?token=${token}`)
}
