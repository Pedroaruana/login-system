import { waitUntil } from "@vercel/functions"
import nodemailer, { type Transporter } from "nodemailer"
import { env } from "../config/env"

type Kind = "reset" | "verify"

const content: Record<Kind, { path: string; subject: string; intro: string; validity: string }> = {
  reset: {
    path: "/reset-password",
    subject: "Recuperação de senha",
    intro: "Recebemos um pedido para redefinir a senha da sua conta. Use o link abaixo para escolher uma nova.",
    validity: "O link vale por 30 minutos e só funciona uma vez.",
  },
  verify: {
    path: "/verify-email",
    subject: "Confirme seu email",
    intro: "Falta só um passo: confirme seu email no link abaixo.",
    validity: "O link vale por 24 horas.",
  },
}

const build = (): Transporter | null => {
  if (!env.SMTP_HOST) return null

  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    // a porta 465 já abre conexão segura, as outras sobem com STARTTLS
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  })
}

let transport = build()

// usado nos testes para capturar a mensagem sem rede
export const useTransport = (t: Transporter | null) => {
  transport = t
}

export const linkFor = (kind: Kind, token: string) => `${env.CLIENT_URL}${content[kind].path}?token=${token}`

// não espera o envio terminar antes de responder: assim o tempo de resposta não entrega se o email existe.
// No Vercel a função congela quando a resposta sai, então o envio é entregue ao waitUntil para acabar antes disso
export const sendLink = (kind: Kind, to: string, token: string) => {
  const url = linkFor(kind, token)

  if (!transport) {
    console.log(`[email:${kind}] ${to} ${url}`)
    return
  }

  const { subject, intro, validity } = content[kind]

  const job = transport
    .sendMail({
      from: env.MAIL_FROM ?? env.SMTP_USER,
      to,
      subject,
      text: `${intro}\n\n${url}\n\n${validity} Se não foi você, ignore esta mensagem.`,
      html: `<p>${intro}</p><p><a href="${url}">${url}</a></p><p>${validity} Se não foi você, ignore esta mensagem.</p>`,
    })
    .catch((err) => {
      // o link vai para o console para não perder o fluxo se o SMTP falhar
      console.error(`falha ao enviar email para ${to}:`, err.message)
      console.log(`[email:${kind}] ${to} ${url}`)
    })

  try {
    waitUntil(job)
  } catch {
    // fora do Vercel não existe contexto de requisição, o envio segue normalmente
  }
}
