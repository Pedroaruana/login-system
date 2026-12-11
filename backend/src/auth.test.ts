import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import type { Server } from "node:http"
import type { AddressInfo } from "node:net"
import type { Transporter } from "nodemailer"
import { Secret, TOTP } from "otpauth"

const adminEmail = `admin${Date.now()}@mail.com`

process.env.NODE_ENV = "test"
process.env.MONGO_URI = process.env.TEST_MONGO_URI ?? "mongodb://127.0.0.1:27017/login-system-test"
process.env.JWT_ACCESS_SECRET = "a".repeat(40)
process.env.JWT_REFRESH_SECRET = "b".repeat(40)
process.env.ADMIN_EMAILS = adminEmail
// os testes nunca mandam email de verdade, mesmo que o .env tenha SMTP
process.env.SMTP_HOST = ""

let server: Server
let base = ""

// cada Client age como um dispositivo, com o próprio cookie
class Client {
  cookie = ""
  token = ""
  lastSetCookie = ""

  async call(method: string, path: string, body?: unknown, auth = true) {
    const res = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(this.cookie ? { Cookie: this.cookie } : {}),
        ...(auth && this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })

    const set = res.headers.getSetCookie().find((c) => c.startsWith("refresh_token="))
    if (set) {
      this.lastSetCookie = set
      this.cookie = set.includes("1970") ? "" : (set.split(";")[0] as string)
    }

    const data = (await res.json().catch(() => ({}))) as Record<string, any>
    if (typeof data.token === "string") this.token = data.token
    return { status: res.status, data }
  }
}

const logsOf = async (fn: () => Promise<unknown>) => {
  const logs: string[] = []
  const orig = console.log
  console.log = (...a: unknown[]) => void logs.push(a.join(" "))
  try {
    await fn()
  } finally {
    console.log = orig
  }
  return logs.join("\n")
}

let n = 0
const newUser = () => ({ name: "Teste", email: `u${Date.now()}${n++}@mail.com`, password: "senha1234" })

const signup = async (c = new Client()) => {
  const u = newUser()
  const res = await c.call("POST", "/auth/register", u)
  assert.equal(res.status, 201)
  return { c, u }
}

const login = async (u: { email: string; password: string }, remember = false) => {
  const c = new Client()
  const res = await c.call("POST", "/auth/login", { email: u.email, password: u.password, remember })
  assert.equal(res.status, 200)
  return c
}

before(async () => {
  const { connectDB } = await import("./config/db")
  const { createApp } = await import("./app")
  await connectDB()
  server = createApp().listen(0)
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  const mongoose = (await import("mongoose")).default
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
  server.close()
})

test("cadastro valida dados e rejeita email repetido", async () => {
  const c = new Client()
  const u = newUser()
  assert.equal((await c.call("POST", "/auth/register", { ...u, password: "abc" })).status, 400)
  assert.equal((await c.call("POST", "/auth/register", u)).status, 201)
  assert.equal((await new Client().call("POST", "/auth/register", u)).status, 409)
})

test("login com senha errada falha e o certo abre sessão", async () => {
  const { u } = await signup()
  const c = new Client()
  assert.equal((await c.call("POST", "/auth/login", { email: u.email, password: "errada123" })).status, 401)
  const ok = await c.call("POST", "/auth/login", { email: u.email, password: u.password })
  assert.equal(ok.status, 200)
  assert.equal(ok.data.user.role, "user")
})

test("5 erros bloqueiam a conta, mesmo com a senha certa", async () => {
  const { u } = await signup()
  const c = new Client()
  for (let i = 0; i < 5; i++) await c.call("POST", "/auth/login", { email: u.email, password: "errada123" })
  const res = await c.call("POST", "/auth/login", { email: u.email, password: u.password })
  assert.equal(res.status, 423)
})

test("lembrar de mim define a duração do cookie", async () => {
  const { u } = await signup()
  const short = await login(u, false)
  assert.doesNotMatch(short.lastSetCookie, /Max-Age/i)
  const long = await login(u, true)
  assert.match(long.lastSetCookie, /Max-Age=\d+/i)
})

test("rota protegida, refresh e logout", async () => {
  const { c } = await signup()
  assert.equal((await new Client().call("GET", "/auth/me")).status, 401)
  assert.equal((await c.call("GET", "/auth/me")).status, 200)

  assert.equal((await c.call("POST", "/auth/refresh", undefined, false)).status, 200)
  assert.equal((await c.call("GET", "/auth/me")).status, 200)

  const old = c.cookie
  assert.equal((await c.call("POST", "/auth/logout")).status, 200)
  c.cookie = old
  assert.equal((await c.call("POST", "/auth/refresh", undefined, false)).status, 401)
})

test("confirmação de email", async () => {
  const c = new Client()
  const u = newUser()
  const logs = await logsOf(() => c.call("POST", "/auth/register", u))
  const token = logs.match(/\[email:verify\].*token=([a-f0-9]+)/)?.[1]
  assert.ok(token)

  assert.equal((await c.call("GET", "/auth/me")).data.user.emailVerified, false)
  assert.equal((await c.call("POST", "/auth/verify-email", { token: "x" })).status, 400)
  assert.equal((await c.call("POST", "/auth/verify-email", { token })).status, 200)
  assert.equal((await c.call("POST", "/auth/verify-email", { token })).status, 400)
  assert.equal((await c.call("GET", "/auth/me")).data.user.emailVerified, true)
  assert.equal((await c.call("POST", "/auth/resend-verification")).status, 400)
})

test("sessões: listar e encerrar em outro dispositivo", async () => {
  const { c: a, u } = await signup()
  const b = await login(u)

  const list = await a.call("GET", "/auth/sessions")
  assert.equal(list.data.sessions.length, 2)
  assert.equal(list.data.sessions.filter((s: { current: boolean }) => s.current).length, 1)

  const other = list.data.sessions.find((s: { current: boolean }) => !s.current)
  assert.equal((await a.call("DELETE", `/auth/sessions/${other.id}`)).status, 200)
  assert.equal((await b.call("GET", "/auth/me")).status, 401)
  assert.equal((await a.call("GET", "/auth/me")).status, 200)
})

test("trocar a senha derruba os outros dispositivos", async () => {
  const { c: a, u } = await signup()
  const b = await login(u)

  assert.equal((await a.call("POST", "/auth/password", { currentPassword: "errada123", newPassword: "novasenha1" })).status, 400)
  assert.equal((await a.call("POST", "/auth/password", { currentPassword: u.password, newPassword: "novasenha1" })).status, 200)

  assert.equal((await b.call("GET", "/auth/me")).status, 401)
  assert.equal((await a.call("GET", "/auth/me")).status, 200)
  await login({ email: u.email, password: "novasenha1" })
})

test("perfil: nome, e troca de email exige senha e refaz a confirmação", async () => {
  const { c, u } = await signup()
  const novo = `novo${Date.now()}@mail.com`

  assert.equal((await c.call("PATCH", "/auth/profile", { name: "Outro Nome" })).data.user.name, "Outro Nome")
  assert.equal((await c.call("PATCH", "/auth/profile", { email: novo, password: "errada123" })).status, 400)

  const res = await c.call("PATCH", "/auth/profile", { email: novo, password: u.password })
  assert.equal(res.status, 200)
  assert.equal(res.data.user.email, novo)
  assert.equal(res.data.user.emailVerified, false)
})

test("2FA: ativar, entrar com código, recuperação e desativar", async () => {
  const { c, u } = await signup()

  const setup = await c.call("POST", "/auth/2fa/setup")
  assert.equal(setup.status, 200)
  const gen = () => new TOTP({ secret: Secret.fromBase32(setup.data.secret), digits: 6, period: 30 }).generate()

  assert.equal((await c.call("POST", "/auth/2fa/enable", { code: "000000" })).status, 400)
  const enabled = await c.call("POST", "/auth/2fa/enable", { code: gen() })
  assert.equal(enabled.status, 200)
  assert.equal(enabled.data.recoveryCodes.length, 8)

  const d = new Client()
  const step1 = await d.call("POST", "/auth/login", { email: u.email, password: u.password })
  assert.equal(step1.data.twoFactor, true)
  assert.equal(d.token, "")
  // o challenge não serve como token de acesso
  assert.equal((await d.call("GET", "/auth/me", undefined, false)).status, 401)
  d.token = step1.data.challenge
  assert.equal((await d.call("GET", "/auth/me")).status, 401)
  d.token = ""

  assert.equal((await d.call("POST", "/auth/2fa/login", { challenge: step1.data.challenge, code: "123456" })).status, 401)
  assert.equal((await d.call("POST", "/auth/2fa/login", { challenge: step1.data.challenge, code: gen() })).status, 200)

  const recovery = enabled.data.recoveryCodes[0]
  const e = new Client()
  const step2 = await e.call("POST", "/auth/login", { email: u.email, password: u.password })
  assert.equal((await e.call("POST", "/auth/2fa/login", { challenge: step2.data.challenge, code: recovery })).status, 200)
  const f = new Client()
  const step3 = await f.call("POST", "/auth/login", { email: u.email, password: u.password })
  assert.equal((await f.call("POST", "/auth/2fa/login", { challenge: step3.data.challenge, code: recovery })).status, 401)

  assert.equal((await c.call("POST", "/auth/2fa/disable", { password: "errada123", code: gen() })).status, 400)
  assert.equal((await c.call("POST", "/auth/2fa/disable", { password: u.password, code: gen() })).status, 200)
  await login(u)
})

test("recuperação de senha encerra todas as sessões", async () => {
  const { c, u } = await signup()
  const logs = await logsOf(() => new Client().call("POST", "/auth/forgot-password", { email: u.email }))
  const token = logs.match(/\[email:reset\].*token=([a-f0-9]+)/)?.[1]
  assert.ok(token)

  const reset = (t: string, p: string) => new Client().call("POST", "/auth/reset-password", { token: t, password: p })
  assert.equal((await reset("x", "novasenha1")).status, 400)
  assert.equal((await reset(token, "novasenha1")).status, 200)
  assert.equal((await reset(token, "outrasenha1")).status, 400)
  assert.equal((await c.call("GET", "/auth/me")).status, 401)
  await login({ email: u.email, password: "novasenha1" })
})

test("admin: lista, promove, bane e protege a própria conta", async () => {
  const admin = new Client()
  assert.equal((await admin.call("POST", "/auth/register", { name: "Adm", email: adminEmail, password: "senha1234" })).data.user.role, "admin")

  const { c: user, u } = await signup()
  assert.equal((await user.call("GET", "/auth/admin/users")).status, 403)

  const list = await admin.call("GET", `/auth/admin/users?search=${encodeURIComponent(u.email)}`)
  assert.equal(list.data.total, 1)
  const target = list.data.users[0]

  assert.equal((await admin.call("PATCH", `/auth/admin/users/${target.id}`, { banned: true })).status, 200)
  assert.equal((await user.call("GET", "/auth/me")).status, 401)
  assert.equal((await new Client().call("POST", "/auth/login", { email: u.email, password: u.password })).status, 403)

  const self = (await admin.call("GET", "/auth/me")).data.user.id
  assert.equal((await admin.call("PATCH", `/auth/admin/users/${self}`, { role: "user" })).status, 400)
  assert.equal((await admin.call("PATCH", "/auth/admin/users/nao-e-id", { banned: false })).status, 404)
})

test("login social não configurado fica de fora", async () => {
  const c = new Client()
  assert.deepEqual((await c.call("GET", "/auth/oauth/providers")).data.providers, [])
  assert.equal((await c.call("GET", "/auth/oauth/github")).status, 404)
})

test("excluir conta", async () => {
  const { c, u } = await signup()
  assert.equal((await c.call("DELETE", "/auth/account", { password: "errada123" })).status, 400)
  assert.equal((await c.call("DELETE", "/auth/account", { password: u.password })).status, 200)
  assert.equal((await new Client().call("POST", "/auth/login", { email: u.email, password: u.password })).status, 401)
})

test("email de recuperação sai pelo SMTP e a falha não quebra o fluxo", async () => {
  const { useTransport } = await import("./utils/mail")
  const { u } = await signup()
  const sent: { to: string; subject: string; text: string }[] = []
  let fail = false

  useTransport({
    sendMail: async (m: { to: string; subject: string; text: string }) => {
      if (fail) throw new Error("smtp fora do ar")
      sent.push(m)
      return {}
    },
  } as unknown as Transporter)

  try {
    const c = new Client()
    assert.equal((await c.call("POST", "/auth/forgot-password", { email: u.email })).status, 200)
    await new Promise((r) => setTimeout(r, 50))
    assert.equal(sent.length, 1)
    assert.equal(sent[0]?.to, u.email)
    assert.equal(sent[0]?.subject, "Recuperação de senha")
    assert.match(sent[0]?.text ?? "", /reset-password\?token=[a-f0-9]{64}/)

    fail = true
    const logs = await logsOf(async () => {
      assert.equal((await c.call("POST", "/auth/forgot-password", { email: u.email })).status, 200)
      await new Promise((r) => setTimeout(r, 50))
    })
    assert.match(logs, /\[email:reset\]/)
  } finally {
    useTransport(null)
  }
})
