import { Schema, model } from "mongoose"

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // contas criadas por login social não têm senha
    passwordHash: { type: String },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    banned: { type: Boolean, default: false },

    emailVerified: { type: Boolean, default: false },
    verifyTokenHash: { type: String },
    verifyTokenExpires: { type: Date },

    resetTokenHash: { type: String },
    resetTokenExpires: { type: Date },

    failedLogins: { type: Number, default: 0 },
    lockUntil: { type: Date },

    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String },
    twoFactorPending: { type: String },
    recoveryHashes: { type: [String], default: [] },

    providers: { type: [new Schema({ name: String, id: String }, { _id: false })], default: [] },
  },
  { timestamps: true }
)

export const User = model("User", userSchema)
