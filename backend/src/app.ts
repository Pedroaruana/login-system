import express from "express"
import cors from "cors"
import helmet from "helmet"
import cookieParser from "cookie-parser"
import { env } from "./config/env"
import authRoutes from "./routes/authRoutes"
import { errorHandler } from "./middleware/error"

export const createApp = () => {
  const app = express()

  // atrás do nginx ou de um proxy, o ip real vem no X-Forwarded-For
  if (env.NODE_ENV === "production") app.set("trust proxy", 1)

  app.use(helmet())
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }))
  app.use(express.json({ limit: "10kb" }))
  app.use(cookieParser())

  app.get("/health", (_req, res) => res.json({ ok: true }))
  app.use("/auth", authRoutes)

  app.use(errorHandler)

  return app
}
