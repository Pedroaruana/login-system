import { env } from "./config/env"
import { connectDB } from "./config/db"
import { createApp } from "./app"

const start = async () => {
  await connectDB()
  createApp().listen(env.PORT, () => console.log(`API em http://localhost:${env.PORT}`))
}

start().catch((err) => {
  console.error("Falha ao iniciar:", err)
  process.exit(1)
})
