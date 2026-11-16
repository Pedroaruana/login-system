import { Router } from "express"
import { rateLimit } from "express-rate-limit"
import * as auth from "../controllers/authController"
import * as account from "../controllers/accountController"
import * as oauth from "../controllers/oauthController"
import { requireAuth } from "../middleware/auth"
import adminRoutes from "./adminRoutes"

const router = Router()
const testing = process.env.NODE_ENV === "test"

const limiter = (limit: number) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: testing ? 10000 : limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { msg: "Muitas tentativas, tente de novo em alguns minutos" },
  })

// rotas públicas que mexem com credencial
const strict = limiter(20)
// rotas de conta, já com login
const moderate = limiter(100)

router.post("/register", strict, auth.register)
router.post("/login", strict, auth.login)
router.post("/2fa/login", strict, auth.twoFactorLogin)
router.post("/forgot-password", strict, auth.forgotPassword)
router.post("/reset-password", strict, auth.resetPassword)
router.post("/verify-email", strict, auth.verifyEmail)
router.post("/refresh", auth.refresh)
router.post("/logout", auth.logout)

router.get("/oauth/providers", oauth.listProviders)
router.get("/oauth/:provider", strict, oauth.start)
router.get("/oauth/:provider/callback", strict, oauth.callback)

router.use(requireAuth, moderate)

router.use("/admin", adminRoutes)

router.get("/me", auth.me)
router.post("/resend-verification", auth.resendVerification)
router.patch("/profile", account.updateProfile)
router.post("/password", account.changePassword)
router.delete("/account", account.deleteAccount)

router.get("/sessions", account.listSessions)
router.delete("/sessions", account.revokeOtherSessions)
router.delete("/sessions/:id", account.revokeSession)

router.post("/2fa/setup", account.twoFactorSetup)
router.post("/2fa/enable", account.twoFactorEnable)
router.post("/2fa/disable", account.twoFactorDisable)

export default router
