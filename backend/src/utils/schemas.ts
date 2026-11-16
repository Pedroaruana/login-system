import { z } from "zod"

export const email = z.string().trim().toLowerCase().pipe(z.email("Email inválido"))

export const password = z
  .string()
  .min(8, "Mínimo de 8 caracteres")
  .max(72, "Máximo de 72 caracteres")
  .regex(/[A-Za-z]/, "Precisa de ao menos uma letra")
  .regex(/\d/, "Precisa de ao menos um número")

export const name = z.string().trim().min(2, "Nome muito curto").max(80, "Nome muito longo")
