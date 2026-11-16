import { describe, expect, it } from "vitest"
import { strength } from "./strength"
import { describeUA } from "./ua"
import { resolve } from "./scenery"

describe("strength", () => {
  it("vazio não tem nota nem rótulo", () => {
    expect(strength("")).toEqual({ score: 0, label: "" })
  })

  it("senhas comuns ficam no máximo em fraca", () => {
    expect(strength("senha1234").score).toBeLessThanOrEqual(1)
  })

  it("repetição de um caractere é a pior nota", () => {
    expect(strength("aaaaaaaaaaaa").score).toBe(0)
  })

  it("longa, mista e com símbolo é forte", () => {
    expect(strength("Cidade-Neon_2077!x")).toMatchObject({ score: 4, label: "Forte" })
  })
})

describe("describeUA", () => {
  it("reconhece Edge antes de Chrome", () => {
    const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36 Edg/120"
    expect(describeUA(ua)).toBe("Edge em Windows")
  })

  it("reconhece Android antes de Linux", () => {
    expect(describeUA("Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36")).toBe("Chrome em Android")
  })

  it("lida com user agent vazio", () => {
    expect(describeUA("")).toBe("Dispositivo desconhecido")
  })
})

describe("resolve", () => {
  it("automático segue o horário", () => {
    expect(resolve("auto", 6)).toBe("dawn")
    expect(resolve("auto", 18)).toBe("dusk")
    expect(resolve("auto", 23)).toBe("night")
  })

  it("escolha manual ignora o horário", () => {
    expect(resolve("storm", 12)).toBe("storm")
  })
})
