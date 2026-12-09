'use client'

/* ──────────────────────────────────────────────────────────────────────
 *  Navidad en el portal del trabajador (1 dic – 6 ene, utils/season.ts).
 *  Mismo diseño que la app Android: banda roja con nieve arriba, adornos
 *  en las tarjetas del Inicio y una escena al final. Nada se mueve.
 *  Las ilustraciones (public/navidad) se hicieron en ElevenLabs.
 * ──────────────────────────────────────────────────────────────────── */

import type { CSSProperties, ReactNode } from 'react'

/** Ilustración decorativa: el lector de pantalla la ignora. */
export function Adorno({ src, style, className = '' }: { src: string; style: CSSProperties; className?: string }) {
  return <img src={`/navidad/${src}.webp`} alt="" aria-hidden draggable={false} className={`absolute pointer-events-none select-none ${className}`} style={style} />
}

// Puntos de nieve fijos [x %, y %].
const PUNTOS: [number, number][] = [
  [5, 30], [16, 14], [29, 42], [38, 22], [50, 55], [59, 18], [70, 38], [82, 26], [92, 48], [11, 78], [25, 92], [44, 80], [55, 66], [97, 74], [3, 58],
]

/**
 * Banda roja de borde a borde (también bajo la barra de estado) con la cabecera adentro.
 * `casa` agrega la casita nevada a la derecha (solo en Inicio).
 */
export function BandaNavidad({ children, casa = false }: { children: ReactNode; casa?: boolean }) {
  return (
    <div className={`relative mx-[calc(50%-50vw)] px-[calc(50vw-50%)] -mt-[env(safe-area-inset-top)] pt-[env(safe-area-inset-top)] bg-linear-to-b from-navidad to-navidad-deep ${casa ? 'pb-11' : 'pb-8'}`}>
      <svg aria-hidden className="absolute inset-x-0 top-0 w-full h-[calc(100%-28px)] pointer-events-none">
        {PUNTOS.map(([x, y], i) => <circle key={i} cx={`${x}%`} cy={`${y}%`} r="1.5" fill="#fff" fillOpacity={i % 2 ? 0.42 : 0.6} />)}
      </svg>
      <svg aria-hidden viewBox="0 0 390 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full h-7 pointer-events-none">
        <defs><linearGradient id="nieve-banda" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#F6F7F8" /></linearGradient></defs>
        <path d="M0 14 C34 4 70 20 112 13 S190 2 238 12 S322 24 390 8 V30 H0Z" fill="url(#nieve-banda)" />
      </svg>
      <div className="relative">
        {/* Alineada al borde del contenido; baja hasta 4 px sobre el final de la banda (pb-11 = 44 px). */}
        {casa && <Adorno src="casa" style={{ right: 0, bottom: -40, width: 122 }} />}
        {children}
      </div>
    </div>
  )
}

/** Final del Inicio: muñeco, pinos y regalos sobre la nieve, de borde a borde. */
export function EscenaNavidad() {
  return (
    <div aria-hidden className="relative isolate mx-[calc(50%-50vw)] mt-5 h-[190px] overflow-hidden">
      <svg viewBox="0 0 390 90" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full h-[90px]">
        <defs><linearGradient id="nieve-suelo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#EEF1F5" /></linearGradient></defs>
        <path d="M0 36 C60 14 130 30 200 22 S330 8 390 26 V90 H0Z" fill="url(#nieve-suelo)" />
      </svg>
      {/* La nieve va de borde a borde; las figuras, dentro del ancho del contenido. */}
      <div className="relative mx-auto max-w-[640px] h-full">
        <Adorno src="pino" style={{ left: 120, bottom: 64, width: 54, opacity: 0.22, zIndex: -1 }} />
        <Adorno src="pino" style={{ left: 236, bottom: 70, width: 44, opacity: 0.18, zIndex: -1 }} />
        <Adorno src="pino" style={{ left: -26, bottom: 30, width: 96 }} />
        <Adorno src="pino" style={{ right: -30, bottom: 34, width: 104 }} />
        <Adorno src="muneco" style={{ left: 58, bottom: 26, width: 104 }} />
        <Adorno src="regalos_par" style={{ left: 196, bottom: 34, width: 88 }} />
      </div>
    </div>
  )
}

/** Nieve sobre el botón redondo del chat. */
export function GorroNieve() {
  return (
    <svg aria-hidden width="48" height="18" viewBox="0 0 48 18" className="absolute -top-[5px] left-1 pointer-events-none">
      <path d="M3 13 C2 6 10 2 17 4 C21 0 30 0 33 4 C40 2 47 6 45 13 C44 16 41 14 39 16 C36 18 34 14 31 16 C27 18 24 14 20 16 C16 18 14 14 10 16 C6 17 4 16 3 13Z" fill="#fff" />
    </svg>
  )
}
