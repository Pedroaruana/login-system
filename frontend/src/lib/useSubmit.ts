import { useState } from "react"
import { ApiError } from "./api"
import { feedback } from "./feedback"

// erro de validação feito no próprio front
export class Invalid extends Error {
  fields: Record<string, string[]>

  constructor(fields: Record<string, string[]>) {
    super("dados inválidos")
    this.fields = fields
  }
}

// controla loading e erros de um formulário
export const useSubmit = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [fields, setFields] = useState<Record<string, string[]>>({})

  const run = async (fn: () => Promise<void>) => {
    setError("")
    setFields({})
    setLoading(true)
    try {
      await fn()
    } catch (err) {
      feedback.error()
      if (err instanceof Invalid || err instanceof ApiError) {
        const f = err.fields
        setFields(f)
        setError(err instanceof ApiError && !Object.keys(f).length ? err.message : "")
      } else {
        setError("Sem conexão com o servidor")
      }
    } finally {
      setLoading(false)
    }
  }

  return { loading, error, fields, run, setError }
}
