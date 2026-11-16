import { useMemo } from "react"
import QRCode from "qrcode"

export const PixelQR = ({ value }: { value: string }) => {
  const cells = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: "M" })
    const size = qr.modules.size
    const out: [number, number][] = []
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (qr.modules.get(y, x)) out.push([x, y])
    return { size, out }
  }, [value])

  // fundo claro e módulos escuros: é o que os leitores esperam
  return (
    <svg
      viewBox={`-2 -2 ${cells.size + 4} ${cells.size + 4}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="QR code para o app autenticador"
      className="w-48 h-48 bg-ink"
    >
      {cells.out.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#07061c" />
      ))}
    </svg>
  )
}
