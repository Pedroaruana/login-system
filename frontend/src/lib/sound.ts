import { useSyncExternalStore } from "react"

const KEY = "sfx"

let ctx: AudioContext | null = null
let on = true

try {
  on = localStorage.getItem(KEY) !== "off"
} catch {
  // sem storage, segue ligado
}

const listeners = new Set<() => void>()

const play = (notes: [number, number][], type: OscillatorType = "square") => {
  if (!on || typeof AudioContext === "undefined") return

  ctx ??= new AudioContext()
  if (ctx.state === "suspended") void ctx.resume()

  let t = ctx.currentTime
  for (const [freq, dur] of notes) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.035, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + dur)
    t += dur
  }
}

export const sfx = {
  click: () => play([[880, 0.04]]),
  error: () => play([[220, 0.1], [165, 0.2]], "sawtooth"),
  success: () => play([[523, 0.07], [659, 0.07], [784, 0.07], [1047, 0.14]]),
}

export const setSound = (value: boolean) => {
  on = value
  try {
    localStorage.setItem(KEY, value ? "on" : "off")
  } catch {
    // ignora
  }
  listeners.forEach((l) => l())
  if (value) sfx.click()
}

export const useSound = () =>
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => on
  )
