import { nextScenery, PALETTES, resolve, useScenery } from "../lib/scenery"
import { setSound, useSound } from "../lib/sound"

export const Hud = () => {
  const sound = useSound()
  const scenery = useScenery()
  const name = scenery === "auto" ? `Auto (${PALETTES[resolve(scenery)].label})` : PALETTES[scenery].label

  return (
    <div className="fixed bottom-2 right-2 z-20 flex sm:flex-col items-end gap-3 sm:gap-2 font-pixel text-[8px]">
      <button
        onClick={nextScenery}
        aria-label={`Cenário: ${name}. Trocar`}
        className="px-btn ghost sm bg-[#07061c]/80"
      >
        <span className="hidden sm:inline">Cenário: </span>
        {name}
      </button>
      <button
        onClick={() => setSound(!sound)}
        aria-pressed={sound}
        aria-label={sound ? "Desligar sons" : "Ligar sons"}
        className="px-btn ghost sm bg-[#07061c]/80"
      >
        <span className="hidden sm:inline">Som: </span>
        {sound ? "ligado" : "mudo"}
      </button>
    </div>
  )
}
