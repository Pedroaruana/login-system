import type { ReactNode } from "react"
import { Type } from "./Type"

type Props = { index: string; title: string; lead?: string; children: ReactNode; footer?: ReactNode }

export const Shell = ({ index, title, lead, children, footer }: Props) => (
  <main className="relative z-10 min-h-screen flex items-center justify-center px-6 pt-14 pb-32">
    <div className="px-panel enter w-full max-w-md">
      <div className="flex justify-between items-center px-5 py-3 border-b-4 border-rule font-pixel text-[9px] text-muted">
        <span>SYS://ACESSO_{index}</span>
        <span className="text-lime">
          <span className="blink">&#9632;</span> ONLINE
        </span>
      </div>

      <div className="px-6 sm:px-8 pt-8 pb-8">
        <h1 className="neon-title text-lg sm:text-xl leading-relaxed">
          <Type text={title} />
        </h1>
        {lead && <p className="mt-3 text-muted">{lead}</p>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-8 pt-5 border-t-4 border-rule">{footer}</div>}
      </div>
    </div>
  </main>
)
