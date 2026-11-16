import { useState, type InputHTMLAttributes, type ReactNode } from "react"

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }

const OPEN = ["...XXXXXX...", ".XX......XX.", "X....XX....X", "X...XXXX...X", ".XX..XX..XX.", "...XXXXXX..."]
const CLOSED = ["X..........X", ".XX......XX.", "...XXXXXX...", "..X.X..X.X..", ".X..X..X..X."]

const PixelEye = ({ open }: { open: boolean }) => {
  const rows = open ? OPEN : CLOSED

  return (
    <svg viewBox="0 0 12 6" width="30" height="15" shapeRendering="crispEdges" fill="currentColor" aria-hidden>
      {rows.flatMap((row, y) =>
        [...row].map((c, x) => (c === "X" ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" /> : null))
      )}
    </svg>
  )
}

export const Field = ({ label, error, id, type, ...rest }: Props) => {
  const fieldId = id ?? rest.name
  const isPassword = type === "password"
  const [visible, setVisible] = useState(false)

  return (
    <div className="mb-6">
      <label htmlFor={fieldId} className="block font-pixel text-[10px] text-cyan">
        &gt; {label}
      </label>
      <div className="relative mt-3">
        <input
          id={fieldId}
          type={isPassword && visible ? "text" : type}
          aria-invalid={!!error}
          className={`w-full bg-[#05041a] border-4 border-rule px-3 py-2 text-2xl text-ink outline-none focus:border-signal aria-[invalid=true]:border-amber placeholder:text-muted ${isPassword ? "pr-16" : ""}`}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={visible}
            className={`absolute right-0 top-0 h-full w-14 flex items-center justify-center hover:text-signal focus-visible:text-signal outline-none ${visible ? "text-cyan" : "text-muted"}`}
          >
            <PixelEye open={visible} />
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-amber">
          ! {error}
        </p>
      )}
    </div>
  )
}

export const Check = ({ label, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string }) => (
  <label className="flex items-center gap-3 cursor-pointer select-none">
    <input type="checkbox" className="peer sr-only" {...rest} />
    <span className="w-5 h-5 border-4 border-rule bg-[#05041a] peer-checked:bg-cyan peer-checked:border-cyan peer-focus-visible:border-signal" />
    <span>{label}</span>
  </label>
)

type SubmitProps = { loading?: boolean; children: ReactNode; variant?: "" | "alt" | "warn" | "ghost"; small?: boolean; className?: string }

export const Submit = ({ loading = false, children, variant = "", small, className = "" }: SubmitProps) => (
  <button type="submit" disabled={loading} className={`px-btn ${variant} ${small ? "sm" : "py-4 w-full"} uppercase ${className}`}>
    {loading ? "Aguarde..." : children}
  </button>
)

export const FormMessage = ({ text, tone }: { text: string; tone: "error" | "ok" }) => (
  <p
    role={tone === "error" ? "alert" : "status"}
    className={`mb-6 border-4 px-3 py-2 ${tone === "error" ? "border-amber text-amber" : "border-lime text-lime"}`}
  >
    {tone === "error" ? "ERRO: " : "OK: "}
    {text}
  </p>
)
