import { afterEach, describe, expect, it } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { Field } from "./Field"

afterEach(cleanup)

describe("Field", () => {
  it("campo de senha alterna entre oculto e visível", () => {
    render(<Field label="Senha" name="password" type="password" defaultValue="segredo123" />)

    const input = screen.getByLabelText(/Senha/, { selector: "input" }) as HTMLInputElement
    expect(input.type).toBe("password")

    fireEvent.click(screen.getByRole("button", { name: "Mostrar senha" }))
    expect(input.type).toBe("text")

    fireEvent.click(screen.getByRole("button", { name: "Ocultar senha" }))
    expect(input.type).toBe("password")
  })

  it("campo comum não tem botão de olho", () => {
    render(<Field label="Email" name="email" type="email" />)
    expect(screen.queryByRole("button")).toBeNull()
  })

  it("mostra o erro e marca o campo como inválido", () => {
    render(<Field label="Email" name="email" error="Email inválido" />)
    expect(screen.getByRole("alert").textContent).toContain("Email inválido")
    expect(screen.getByLabelText(/Email/, { selector: "input" }).getAttribute("aria-invalid")).toBe("true")
  })
})
