import type { Request, Response } from "express"
import { isValidObjectId } from "mongoose"
import { z } from "zod"
import { Session } from "../models/Session"
import { User } from "../models/User"
import type { AuthedRequest } from "../middleware/auth"

const PAGE = 15

const listSchema = z.object({
  search: z.string().trim().max(80).default(""),
  page: z.coerce.number().int().min(1).default(1),
})

const patchSchema = z.object({ role: z.enum(["user", "admin"]).optional(), banned: z.boolean().optional() })

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

export const listUsers = async (req: Request, res: Response) => {
  const { search, page } = listSchema.parse(req.query)

  const filter = search
    ? { $or: [{ email: new RegExp(escape(search), "i") }, { name: new RegExp(escape(search), "i") }] }
    : {}

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE)
      .limit(PAGE),
    User.countDocuments(filter),
  ])

  return res.json({
    total,
    pages: Math.max(1, Math.ceil(total / PAGE)),
    users: users.map((u) => ({
      id: u.id as string,
      name: u.name,
      email: u.email,
      role: u.role,
      banned: u.banned,
      emailVerified: u.emailVerified,
      twoFactorEnabled: u.twoFactorEnabled,
      createdAt: u.createdAt,
    })),
  })
}

export const updateUser = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  const data = patchSchema.parse(req.body)

  if (!isValidObjectId(id)) return res.status(404).json({ msg: "Usuário não encontrado" })
  if (id === (req as AuthedRequest).userId) {
    return res.status(400).json({ msg: "Você não pode alterar a própria conta aqui" })
  }

  const user = await User.findById(id)
  if (!user) return res.status(404).json({ msg: "Usuário não encontrado" })

  if (data.role) user.role = data.role
  if (data.banned !== undefined) user.banned = data.banned
  await user.save()

  if (user.banned) await Session.deleteMany({ userId: user.id })

  return res.json({ msg: "Usuário atualizado" })
}
