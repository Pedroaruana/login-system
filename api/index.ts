import type { IncomingMessage, ServerResponse } from "node:http"
import { createApp } from "../backend/src/app"
import { connectDB } from "../backend/src/config/db"

// entrada da API no Vercel: o mesmo app do Express, só que sem o listen
const app = createApp()

export default async (req: IncomingMessage, res: ServerResponse) => {
  try {
    await connectDB()
  } catch (err) {
    console.error("falha ao conectar no banco:", err)
    res.statusCode = 503
    res.setHeader("Content-Type", "application/json")
    res.end(JSON.stringify({ msg: "Banco de dados indisponível" }))
    return
  }

  app(req, res)
}
