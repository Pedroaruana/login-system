import { Router } from "express"
import * as admin from "../controllers/adminController"
import { requireAdmin, requireAuth } from "../middleware/auth"

const router = Router()

router.use(requireAuth, requireAdmin)

router.get("/users", admin.listUsers)
router.patch("/users/:id", admin.updateUser)

export default router
