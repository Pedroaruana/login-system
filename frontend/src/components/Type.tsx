import { useEffect, useState } from "react"

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

// digita o texto letra por letra. O resto fica invisível para o layout não pular
export const Type = ({ text, speed = 38 }: { text: string; speed?: number }) => {
  const [n, setN] = useState(reduced() ? text.length : 0)

  useEffect(() => {
    if (reduced()) return setN(text.length)
    setN(0)
    const id = window.setInterval(() => {
      setN((v) => {
        if (v >= text.length) {
          clearInterval(id)
          return v
        }
        return v + 1
      })
    }, speed)
    return () => clearInterval(id)
  }, [text, speed])

  return (
    <span aria-label={text}>
      <span aria-hidden>
        {text.slice(0, n)}
        <span className="invisible">{text.slice(n)}</span>
      </span>
    </span>
  )
}
