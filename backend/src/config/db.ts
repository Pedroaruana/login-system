import mongoose from "mongoose"
import { env } from "./env"

let pending: Promise<unknown> | null = null

// no Vercel a função pode ser chamada várias vezes na mesma instância, então reaproveita a conexão
export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return

  pending ??= mongoose
    .connect(env.MONGO_URI)
    .then(() => console.log("MongoDB conectado"))
    .catch((err) => {
      pending = null
      throw err
    })

  await pending
}
