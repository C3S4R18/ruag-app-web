'use client'

import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { EASE_IOS, PrimaryButton } from '@/components/worker/ios'

/* ──────────────────────────────────────────────────────────────────────
 *  Guía de uso del portal (rediseño 11.0, igual que WorkerTourOverlay de
 *  la app): bienvenida y 7 pasos con un foco que se desliza al elemento.
 *  Avanza solo con los botones; Escape la cierra y las flechas navegan.
 * ──────────────────────────────────────────────────────────────────── */

/** Se muestra sola una vez por equipo; luego desde Perfil › Guía de uso. */
export const TOUR_VISTO = 'ruag_tour_11'

const PASOS: { target: string | null; titulo: string; texto: string }[] = [
    { target: null, titulo: 'Conoce tu portal', texto: 'Te muestro dónde está cada cosa en 7 pasos cortos. Puedes verla otra vez desde Perfil.' },
    { target: '#wt-today', titulo: 'Para hoy', texto: 'Aquí aparece lo que te toca: firmar, leer o renovar un documento. Si no hay nada, estás al día.' },
    { target: '#wt-ficha', titulo: 'Mi ficha', texto: 'Tus datos personales, laborales y tus documentos. Mantenla al día.' },
    { target: '#wt-documents', titulo: 'Registros', texto: 'Los documentos de SSOMA y RRHH que debes firmar. Firmas con tu dedo, aquí mismo.' },
    { target: '#wt-uploads', titulo: 'SSOMA', texto: 'Archivos y anexos que administración comparte contigo. Ábrelos cuando los necesites.' },
    { target: '#wt-lectura', titulo: 'Lectura', texto: 'Documentos que debes leer. Cada descarga queda registrada como constancia.' },
    { target: '#wt-profile', titulo: 'Perfil', texto: 'Tu foto, tu cuenta, la ayuda y esta guía, por si quieres verla otra vez.' },
    { target: '#wt-chat', titulo: 'Chat con administración', texto: '¿Tienes dudas o algo cambió en tus datos? Escríbeles por aquí.' },
]
const TOTAL = PASOS.length - 1
const MARGEN = 6
const RESORTE = { type: 'spring', damping: 40, stiffness: 380 } as const

export default function WorkerTour({ open, onClose }: { open: boolean; onClose: () => void }) {
    const [i, setI] = useState(0)
    const [rect, setRect] = useState<DOMRect | null>(null)
    const paso = PASOS[i]

    useEffect(() => { if (open) setI(0) }, [open])

    const cerrar = useCallback(() => {
        try { localStorage.setItem(TOUR_VISTO, '1') } catch { /* sin almacenamiento */ }
        onClose()
    }, [onClose])
    const siguiente = useCallback(() => (i < TOTAL ? setI(i + 1) : cerrar()), [i, cerrar])
    const atras = useCallback(() => setI((n) => Math.max(0, n - 1)), [])

    // Mide el elemento del paso (y lo trae a la vista si está dentro de una lista).
    useLayoutEffect(() => {
        if (!open || !paso.target) { setRect(null); return }
        const el = document.querySelector(paso.target) as HTMLElement | null
        if (!el) { setRect(null); return }
        el.scrollIntoView({ block: 'center', behavior: 'smooth' })
        const medir = () => setRect(el.getBoundingClientRect())
        medir()
        const t = setTimeout(medir, 320)
        window.addEventListener('resize', medir)
        return () => { clearTimeout(t); window.removeEventListener('resize', medir) }
    }, [open, paso.target])

    useEffect(() => {
        if (!open) return
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') cerrar()
            else if (e.key === 'ArrowRight') siguiente()
            else if (e.key === 'ArrowLeft') atras()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [open, cerrar, siguiente, atras])

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    className="ios-ui fixed inset-0 z-[95]" role="dialog" aria-modal="true" aria-label="Guía de uso"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: EASE_IOS }}
                >
                    {i === 0 || !rect ? (
                        <div className="absolute inset-0 bg-ink/60" />
                    ) : (
                        <motion.div
                            aria-hidden
                            className="absolute rounded-xl pointer-events-none"
                            style={{ boxShadow: '0 0 0 9999px rgba(17,20,24,0.6)' }}
                            initial={false}
                            animate={{ left: rect.left - MARGEN, top: rect.top - MARGEN, width: rect.width + MARGEN * 2, height: rect.height + MARGEN * 2 }}
                            transition={RESORTE}
                        />
                    )}

                    {i === 0 ? (
                        <div className="absolute inset-0 flex items-center justify-center p-4">
                        <motion.div
                            className="w-full max-w-[360px] rounded-xl bg-paper p-5 text-center"
                            initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22, ease: EASE_IOS }}
                        >
                            <img src="/apple-icon.png" alt="" className="mx-auto w-14 h-14 rounded-[13px]" />
                            <h2 className="mt-3 text-[22px] leading-7 font-semibold text-ink">{paso.titulo}</h2>
                            <p className="mt-1.5 text-[15px] leading-5 text-muted">{paso.texto}</p>
                            <PrimaryButton className="mt-5" onClick={siguiente}>Empezar</PrimaryButton>
                            <button type="button" onClick={cerrar} className="mt-1 w-full min-h-[44px] text-[15px] font-medium text-muted">Ahora no</button>
                        </motion.div>
                        </div>
                    ) : rect && (
                        <Tarjeta rect={rect} key={i} paso={paso} n={i} onAtras={i > 1 ? atras : undefined} onSiguiente={siguiente} onSaltar={cerrar} />
                    )}
                </motion.div>
            )}
        </AnimatePresence>
    )
}

function Tarjeta({ rect, paso, n, onAtras, onSiguiente, onSaltar }: {
    rect: DOMRect; paso: (typeof PASOS)[number]; n: number
    onAtras?: () => void; onSiguiente: () => void; onSaltar: () => void
}) {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const ancho = Math.min(343, vw - 32)
    const centro = rect.left + rect.width / 2
    const left = Math.min(Math.max(centro - ancho / 2, 16), vw - 16 - ancho)
    // Si el elemento está arriba, la tarjeta va debajo; si está abajo (barra de pestañas), encima.
    const debajo = rect.top + rect.height / 2 < vh / 2
    const flecha = Math.min(Math.max(centro - left, 20), ancho - 20)
    const ultimo = n === TOTAL

    return (
        <motion.div
            className="absolute rounded-xl bg-paper p-4 shadow-[0_12px_32px_rgba(17,20,24,0.24)]"
            style={{ left, width: ancho, ...(debajo ? { top: rect.bottom + MARGEN + 12 } : { bottom: vh - rect.top + MARGEN + 12 }) }}
            initial={{ opacity: 0, y: debajo ? -6 : 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: EASE_IOS }}
            aria-live="polite"
        >
            <span aria-hidden className="absolute w-3 h-3 bg-paper rotate-45"
                style={{ left: flecha - 6, ...(debajo ? { top: -6 } : { bottom: -6 }) }} />
            <p className="text-[13px] leading-[18px] font-medium text-muted tnum">Paso {n} de {TOTAL}</p>
            <h2 className="mt-0.5 text-[20px] leading-[25px] font-semibold text-ink">{paso.titulo}</h2>
            <p className="mt-1 text-[15px] leading-5 text-muted">{paso.texto}</p>
            <div className="mt-3 flex items-center gap-2">
                {!ultimo && <button type="button" onClick={onSaltar} className="min-h-[44px] px-1 text-[15px] text-muted">Saltar</button>}
                <span className="flex-1" />
                {onAtras && <button type="button" onClick={onAtras} className="min-h-[44px] px-3 text-[15px] font-medium text-ink">Atrás</button>}
                <button type="button" onClick={onSiguiente} className="ios-press h-11 flex items-center">
                    <span className="h-9 px-4 rounded-full bg-ink text-white text-[15px] font-semibold flex items-center">{ultimo ? 'Listo' : 'Siguiente'}</span>
                </button>
            </div>
        </motion.div>
    )
}
