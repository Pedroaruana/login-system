import { useSyncExternalStore } from "react"

export type Scenery = "auto" | "night" | "dawn" | "dusk" | "storm"
export type Period = Exclude<Scenery, "auto">

export type Palette = {
  label: string
  bands: string[]
  clouds: [string, string]
  stars: number
  rain: number
  glow: string
  lightning: boolean
}

export const ORDER: Scenery[] = ["auto", "night", "dawn", "dusk", "storm"]

export const PALETTES: Record<Period, Palette> = {
  night: {
    label: "Noite",
    bands: ["#0a0836", "#150f5a", "#221478", "#3a1a96", "#5a22a8", "#8a2bb0", "#c2379f", "#ff5aa8"],
    clouds: ["#27348f", "#1c6e86"],
    stars: 1,
    rain: 1,
    glow: "#c026d3",
    lightning: false,
  },
  dawn: {
    label: "Amanhecer",
    bands: ["#1a1650", "#2c2478", "#4a3a9a", "#7a4aa8", "#b85aa0", "#e87a8a", "#ffa86a", "#ffd08a"],
    clouds: ["#6a4a9a", "#b86a8a"],
    stars: 0.25,
    rain: 0.3,
    glow: "#ff9a6a",
    lightning: false,
  },
  dusk: {
    label: "Crepúsculo",
    bands: ["#120a3a", "#2a0f55", "#4d1470", "#7a1a80", "#a8227a", "#d83a6a", "#ff6a4a", "#ffa04a"],
    clouds: ["#5a1a70", "#a02a6a"],
    stars: 0.15,
    rain: 0.5,
    glow: "#ff5a7a",
    lightning: false,
  },
  storm: {
    label: "Tempestade",
    bands: ["#05040f", "#0a0a22", "#10103a", "#161850", "#1c2060", "#22286e", "#2a3280", "#323c8a"],
    clouds: ["#161a4a", "#1c2a5a"],
    stars: 0,
    rain: 2.6,
    glow: "#3a6aff",
    lightning: true,
  },
}

export const resolve = (value: Scenery, hour = new Date().getHours()): Period => {
  if (value !== "auto") return value
  if (hour >= 5 && hour < 9) return "dawn"
  if (hour >= 17 && hour < 20) return "dusk"
  return "night"
}

const KEY = "scenery"
let current: Scenery = "auto"

try {
  const saved = localStorage.getItem(KEY) as Scenery | null
  if (saved && ORDER.includes(saved)) current = saved
} catch {
  // sem storage, fica no automático
}

const listeners = new Set<() => void>()

export const setScenery = (value: Scenery) => {
  current = value
  try {
    localStorage.setItem(KEY, value)
  } catch {
    // ignora
  }
  listeners.forEach((l) => l())
}

export const nextScenery = () => setScenery(ORDER[(ORDER.indexOf(current) + 1) % ORDER.length] as Scenery)

export const useScenery = () =>
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => current
  )

// eventos que a cidade escuta: erro faz cair um raio, sucesso acende tudo
export type CityEvent = "error" | "success"
const cityListeners = new Set<(e: CityEvent) => void>()

export const emitCity = (e: CityEvent) => cityListeners.forEach((l) => l(e))

export const onCity = (l: (e: CityEvent) => void) => {
  cityListeners.add(l)
  return () => {
    cityListeners.delete(l)
  }
}
