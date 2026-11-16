import { strength } from "../lib/strength"

const COLORS = ["bg-signal", "bg-signal", "bg-amber", "bg-lime", "bg-lime"]

export const Strength = ({ value }: { value: string }) => {
  const { score, label } = strength(value)

  if (!value) return null

  return (
    <div className="-mt-3 mb-6" aria-live="polite">
      <div className="flex gap-1" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-3 flex-1 ${i <= score ? COLORS[score] : "bg-rule"}`} />
        ))}
      </div>
      <p className="mt-1 text-muted">Força: {label}</p>
    </div>
  )
}
