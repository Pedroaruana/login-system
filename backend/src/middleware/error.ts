import type { ErrorRequestHandler } from "express"
import { ZodError, z } from "zod"

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ msg: "Dados inválidos", errors: z.flattenError(err).fieldErrors })
  }

  // corrida no cadastro: dois pedidos com o mesmo email
  if (err?.code === 11000) {
    return res.status(409).json({ msg: "Email já cadastrado" })
  }

  console.error(err)
  return res.status(500).json({ msg: "Erro interno" })
}
