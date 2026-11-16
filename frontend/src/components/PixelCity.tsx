import { useEffect, useRef } from "react"
import { onCity, PALETTES, resolve, useScenery, type Palette } from "../lib/scenery"

// resolução interna fixa: o canvas é escalado sem suavização, daí o pixel grosso
const H = 180
const NEON = ["#ff2e97", "#25f4ee", "#39ff88", "#ff9f1c", "#ffe14d", "#b45cff"]
const FX_FRAMES = 16

const mulberry = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

type Pt = { x: number; y: number; c: string; on: boolean }
type Sign = { x: number; y: number; w: number; h: number; c: string; glyphs: [number, number][]; on: boolean }
type Ship = { x: number; y: number; w: number; v: number; c: string }
type Drop = { x: number; y: number; l: number; v: number }
type Fx = { kind: "error" | "success" | "flash"; t: number; bolt: [number, number][] }

type Scene = {
  W: number
  palette: Palette
  base: HTMLCanvasElement
  stars: Pt[]
  flick: Pt[]
  beacons: Pt[]
  signs: Sign[]
  ships: Ship[]
  drops: Drop[]
  frame: number
  fx: Fx | null
  rnd: () => number
}

const fill = (g: CanvasRenderingContext2D, c: string, x: number, y: number, w: number, h: number, a = 1) => {
  g.globalAlpha = a
  g.fillStyle = c
  g.fillRect(Math.round(x), Math.round(y), w, h)
  g.globalAlpha = 1
}

const build = (W: number, palette: Palette): Scene => {
  const r = mulberry(7)
  const pick = <T,>(a: T[]): T => a[Math.floor(r() * a.length)] as T
  const base = document.createElement("canvas")
  base.width = W
  base.height = H
  const g = base.getContext("2d") as CanvasRenderingContext2D

  const stars: Pt[] = []
  const flick: Pt[] = []
  const beacons: Pt[] = []
  const signs: Sign[] = []

  // céu em faixas com dither
  const { bands } = palette
  for (let y = 0; y < H; y++) {
    const t = Math.pow(y / H, 1.3) * (bands.length - 1)
    const i = Math.floor(t)
    const f = t - i
    const cur = bands[i] as string
    const next = bands[Math.min(i + 1, bands.length - 1)] as string
    fill(g, f > 0.85 ? next : cur, 0, y, W, 1)
    if (f > 0.5 && f <= 0.85) for (let x = y % 2; x < W; x += 2) fill(g, next, x, y, 1, 1)
  }

  // nuvens
  for (let n = 0; n < Math.ceil(W / 60) + 3; n++) {
    const cx = r() * W
    const cy = 35 + r() * 70
    const cw = 20 + r() * 40
    const col = r() < 0.35 ? palette.clouds[1] : palette.clouds[0]
    for (let dy = -3; dy <= 3; dy++) {
      const rw = cw * (1 - Math.abs(dy) / 4) * (0.7 + r() * 0.3)
      fill(g, col, cx - rw / 2, cy + dy * 2, rw, 2, 0.55)
    }
  }

  const starCount = Math.round((W / 4) * palette.stars)
  for (let i = 0; i < starCount; i++) {
    stars.push({
      x: Math.floor(r() * W),
      y: Math.floor(r() * H * 0.55),
      c: pick(["#ffffff", "#25f4ee", "#ff2e97", "#b45cff"]),
      on: r() < 0.7,
    })
  }

  const building = (x: number, w: number, top: number, body: string, edge: string, dens: number, wins: string[], antenna = 0) => {
    fill(g, body, x, top, w, H - top)
    fill(g, edge, x, top, w, 1)
    fill(g, edge, x + w - 1, top, 1, H - top, 0.6)
    for (let wy = top + 4; wy < H - 20; wy += 4) {
      for (let wx = x + 2; wx < x + w - 3; wx += 3) {
        if (r() >= dens) continue
        const c = pick(wins)
        if (r() < 0.06) flick.push({ x: wx, y: wy, c, on: true })
        else fill(g, c, wx, wy, 2, 2)
      }
    }
    if (antenna) {
      const ax = x + Math.floor(w / 2)
      fill(g, edge, ax, top - antenna, 1, antenna)
      beacons.push({ x: ax, y: top - antenna - 1, c: "#ff2e97", on: true })
    }
  }

  // fundo distante
  for (let x = -6; x < W; ) {
    const w = 10 + Math.floor(r() * 14)
    building(x, w, Math.floor(H * (0.45 + r() * 0.3)), "#1a1259", "#2c1f85", 0.12, ["#4a3bb5", "#2f8fa8"], r() < 0.3 ? 6 + Math.floor(r() * 12) : 0)
    x += w + Math.floor(r() * 3)
  }

  // meio
  for (let x = -4; x < W; ) {
    const w = 14 + Math.floor(r() * 16)
    building(x, w, Math.floor(H * (0.58 + r() * 0.26)), "#100a36", "#241a70", 0.3, NEON, r() < 0.2 ? 5 + Math.floor(r() * 8) : 0)
    x += w + Math.floor(r() * 2)
  }

  // torre principal em andares
  const s = Math.min(1, W / 220)
  const hx = Math.floor(W * 0.46)
  let top = 38
  let tw = Math.max(14, Math.floor(20 * s))
  for (let i = 0; i < 6; i++) {
    building(hx - Math.floor(tw / 2), tw, top, "#0c0830", "#2a1d80", 0.5, NEON, i === 0 ? 26 : 0)
    fill(g, pick(NEON), hx - Math.floor(tw / 2), top + 2, tw, 1, 0.9)
    top += 14 + Math.floor(r() * 6)
    tw += Math.max(2, Math.floor((3 + r() * 5) * s))
  }

  // prédios da frente nas bordas, com letreiros
  const near = (x: number, w: number, top: number) => {
    building(x, w, top, "#05041a", "#1a1450", 0.35, NEON)
    const n = 2 + Math.floor(r() * 2)
    for (let i = 0; i < n; i++) {
      const sw = 5 + Math.floor(r() * 3)
      const sh = 22 + Math.floor(r() * 22)
      if (w < sw + 4) continue
      const glyphs: [number, number][] = []
      for (let gy = 0; gy < sh - 4; gy += 4) for (let gx = 0; gx < sw - 3; gx += 3) if (r() < 0.65) glyphs.push([gx, gy])
      signs.push({
        x: x + 2 + Math.floor(r() * (w - sw - 3)),
        y: top + 10 + Math.floor(r() * Math.max(1, H - top - sh - 40)),
        w: sw,
        h: sh,
        c: pick(NEON),
        glyphs,
        on: true,
      })
    }
  }
  const lw = Math.max(16, Math.min(44, Math.floor(W * 0.2)))
  const rw = Math.max(16, Math.min(40, Math.floor(W * 0.18)))
  near(-2, lw, 0)
  near(W - rw, rw + 2, 12)

  // ponte, brilho no chão e figura
  fill(g, "#0a0620", 0, H - 14, W, 14)
  for (let i = 0; i < 30; i++) fill(g, palette.glow, 0, H - 30 + i, W, 1, (i / 30) * 0.35)
  fill(g, "#07051a", 0, H - 20, W, 5)
  fill(g, "#ff2e97", 0, H - 15, W, 1, 0.85)
  for (let x = 3; x < W; x += 7) fill(g, pick(NEON), x, H - 18, 1, 1)
  const fx = Math.floor(W * 0.52)
  fill(g, "#05030f", fx, H - 28, 2, 7)
  fill(g, "#05030f", fx, H - 30, 2, 2)

  const ships: Ship[] = Array.from({ length: Math.max(3, Math.ceil(W / 70)) }, () => ({
    x: r() * W,
    y: 14 + Math.floor(r() * 60),
    w: 10 + Math.floor(r() * 8),
    v: (0.15 + r() * 0.35) * (r() < 0.5 ? -1 : 1),
    c: pick(NEON),
  }))

  const drops: Drop[] = Array.from({ length: Math.ceil((W / 3) * palette.rain) }, () => ({
    x: Math.floor(r() * W),
    y: Math.floor(r() * H),
    l: 3 + Math.floor(r() * 3),
    v: 3 + Math.floor(r() * 3),
  }))

  return { W, palette, base, stars, flick, beacons, signs, ships, drops, frame: 0, fx: null, rnd: mulberry(99) }
}

// raio em zigue-zague, de cima até perto do chão
const makeBolt = (s: Scene): [number, number][] => {
  const pts: [number, number][] = []
  let x = Math.floor(s.rnd() * s.W)
  for (let y = 0; y < H * 0.62; y += 3) {
    x += Math.floor(s.rnd() * 5) - 2
    pts.push([x, y])
  }
  return pts
}

const trigger = (s: Scene, kind: Fx["kind"]) => {
  s.fx = { kind, t: 0, bolt: kind === "success" ? [] : makeBolt(s) }
}

const step = (s: Scene) => {
  const { rnd } = s
  s.frame++

  for (const p of s.stars) if (rnd() < 0.02) p.on = !p.on
  for (const p of s.flick) if (rnd() < 0.03) p.on = !p.on
  if (s.frame % 20 === 0) for (const b of s.beacons) b.on = !b.on

  if (s.fx) {
    s.fx.t++
    // erro: letreiros tremem. sucesso: todos acesos
    for (const sg of s.signs) sg.on = s.fx.kind === "error" ? rnd() < 0.5 : s.fx.kind === "success" ? true : sg.on
    if (s.fx.t > (s.fx.kind === "flash" ? 7 : FX_FRAMES)) {
      for (const sg of s.signs) sg.on = true
      s.fx = null
    }
  } else {
    for (const sg of s.signs) if (rnd() < 0.012) sg.on = !sg.on
    if (s.palette.lightning && rnd() < 0.015) trigger(s, "flash")
  }

  for (const sh of s.ships) {
    sh.x += sh.v
    if (sh.v > 0 && sh.x > s.W + 20) sh.x = -20
    if (sh.v < 0 && sh.x < -20) sh.x = s.W + 20
  }
  for (const d of s.drops) {
    d.y += d.v
    if (d.y > H) {
      d.y = -d.l
      d.x = Math.floor(rnd() * s.W)
    }
  }
}

const draw = (g: CanvasRenderingContext2D, s: Scene) => {
  g.drawImage(s.base, 0, 0)

  for (const p of s.stars) if (p.on) fill(g, p.c, p.x, p.y, 1, 1)
  for (const p of s.flick) if (p.on) fill(g, p.c, p.x, p.y, 2, 2)
  for (const b of s.beacons) if (b.on) fill(g, b.c, b.x, b.y, 2, 2)

  for (const sg of s.signs) {
    if (!sg.on) {
      fill(g, "#0a0820", sg.x, sg.y, sg.w, sg.h)
      continue
    }
    fill(g, sg.c, sg.x - 2, sg.y - 2, sg.w + 4, sg.h + 4, 0.18)
    fill(g, "#0a0820", sg.x, sg.y, sg.w, sg.h)
    fill(g, sg.c, sg.x, sg.y, sg.w, 1)
    fill(g, sg.c, sg.x, sg.y + sg.h - 1, sg.w, 1)
    fill(g, sg.c, sg.x, sg.y, 1, sg.h)
    fill(g, sg.c, sg.x + sg.w - 1, sg.y, 1, sg.h)
    for (const [gx, gy] of sg.glyphs) fill(g, sg.c, sg.x + 2 + gx, sg.y + 3 + gy, 2, 3)
  }

  for (const sh of s.ships) {
    fill(g, "#1b1b55", sh.x, sh.y, sh.w, 2)
    fill(g, "#2e2e8c", sh.x + 2, sh.y - 1, sh.w - 4, 1)
    fill(g, sh.c, sh.x + Math.floor(sh.w / 2) - 1, sh.y + 2, 2, 1)
    fill(g, "#ff2e97", sh.v > 0 ? sh.x : sh.x + sh.w - 1, sh.y, 1, 1)
  }

  for (const d of s.drops) fill(g, "#8fa2ff", d.x, d.y, 1, d.l, 0.35)

  if (s.fx) {
    const { kind, t, bolt } = s.fx
    if (kind === "success") {
      fill(g, "#25f4ee", 0, 0, s.W, H, Math.max(0, 0.22 - t * 0.014))
      return
    }
    if (t < 2) fill(g, "#ffffff", 0, 0, s.W, H, kind === "flash" ? 0.3 : 0.45)
    else if (kind === "error") fill(g, "#ff1e4a", 0, 0, s.W, H, Math.max(0, 0.2 - (t - 2) * 0.015))
    if (t < 5) {
      for (const [x, y] of bolt) {
        fill(g, "#ff2e97", x - 1, y, 4, 3, 0.45)
        fill(g, "#ffffff", x, y, 2, 3)
      }
    }
  }
}

export const PixelCity = () => {
  const ref = useRef<HTMLCanvasElement>(null)
  const scenery = useScenery()

  useEffect(() => {
    const canvas = ref.current
    const g = canvas?.getContext("2d")
    if (!canvas || !g) return

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const palette = PALETTES[resolve(scenery)]
    let scene: Scene
    let raf = 0
    let last = 0
    let resizeTimer = 0

    const setup = () => {
      const ratio = window.innerHeight > 0 ? window.innerWidth / window.innerHeight : 16 / 9
      const W = Math.min(600, Math.max(110, Math.ceil(H * ratio)))
      canvas.width = W
      canvas.height = H
      scene = build(W, palette)
      draw(g, scene)
    }

    // ~15 fps, combina com o visual
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      if (t - last < 66) return
      last = t
      step(scene)
      draw(g, scene)
    }

    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(setup, 150)
    }

    setup()
    if (!reduce) raf = requestAnimationFrame(loop)
    window.addEventListener("resize", onResize)
    const off = onCity((e) => {
      if (!reduce) trigger(scene, e)
    })

    return () => {
      off()
      cancelAnimationFrame(raf)
      clearTimeout(resizeTimer)
      window.removeEventListener("resize", onResize)
    }
  }, [scenery])

  return (
    <>
      <canvas ref={ref} aria-hidden className="fixed inset-0 w-full h-full z-0" style={{ imageRendering: "pixelated" }} />
      <div aria-hidden className="scanlines fixed inset-0 z-[1] pointer-events-none" />
    </>
  )
}
