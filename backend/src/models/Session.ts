import { Schema, model } from "mongoose"

const sessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    userAgent: { type: String, default: "" },
    ip: { type: String, default: "" },
    remember: { type: Boolean, default: false },
    lastUsed: { type: Date, default: Date.now },
    // o mongo apaga sozinho quando passa dessa data
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  { timestamps: true }
)

export const Session = model("Session", sessionSchema)
