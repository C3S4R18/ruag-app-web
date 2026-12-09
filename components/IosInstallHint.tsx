'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { Share, SquarePlus } from 'lucide-react'
import { EASE_IOS, Group, PrimaryButton } from '@/components/worker/ios'

const CLAVE = 'ruag-ios-install-hint'
const DIAS_ENTRE_AVISOS = 14

export const esIos = () =>
    /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const estaInstalada = () =>
    window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true

const PASOS = [
    { titulo: 'Toca Compartir', detalle: 'Abajo, en la barra de Safari', icono: <Share size={22} strokeWidth={1.9} aria-hidden /> },
    { titulo: 'Elige “Agregar a inicio”', detalle: 'Desliza la lista si no lo ves', icono: <SquarePlus size={22} strokeWidth={1.9} aria-hidden /> },
    { titulo: 'Toca “Agregar”', detalle: 'Arriba a la derecha', icono: <span className="text-[15px] font-semibold">Agregar</span> },
]

/** Hoja de iOS que enseña a instalar la web desde Safari. */
export function IosInstallSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
    return (
        <AnimatePresence>
            {open && (
                <div className="ios-ui fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Instala RUAG Digital"
                    onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
                    <motion.div className="absolute inset-0 bg-ink/45" onClick={onClose}
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        transition={{ duration: 0.22, ease: EASE_IOS }} />
                    <motion.section
                        className="absolute inset-x-0 bottom-0 mx-auto max-w-[640px] rounded-t-xl bg-bone px-4 pt-1.5 pb-[calc(34px+env(safe-area-inset-bottom))]"
                        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
                        transition={{ type: 'spring', damping: 40, stiffness: 380 }}
                    >
                        <div className="flex justify-center" aria-hidden><span className="w-9 h-[5px] rounded-full bg-[#C9CDD3]" /></div>
                        <div className="mt-5 flex flex-col items-center text-center">
                            <img src="/apple-icon.png" alt="" className="w-16 h-16 rounded-[15px]" />
                            <h2 className="mt-3.5 text-[22px] leading-7 font-semibold text-ink">Ponla en tu inicio</h2>
                            <p className="mt-1.5 mx-3 text-[15px] leading-5 text-muted">Se abre como una app, a pantalla completa y sin la barra de Safari.</p>
                        </div>
                        <Group className="mt-5">
                            {PASOS.map((p, i) => (
                                <div key={p.titulo} className="ios-row flex items-center gap-3.5 pl-4">
                                    <span className="w-7 h-7 shrink-0 rounded-full bg-ink text-white text-[15px] font-semibold flex items-center justify-center">{i + 1}</span>
                                    <span className="ios-row-body flex-1 min-w-0 flex items-center gap-3 py-3 pr-4">
                                        <span className="flex-1 min-w-0">
                                            <span className="block text-[17px] leading-[22px] text-ink">{p.titulo}</span>
                                            <span className="block text-[13px] leading-[18px] text-muted">{p.detalle}</span>
                                        </span>
                                        <span className="text-ink shrink-0">{p.icono}</span>
                                    </span>
                                </div>
                            ))}
                        </Group>
                        <PrimaryButton className="mt-5" onClick={onClose}>Entendido</PrimaryButton>
                    </motion.section>
                </div>
            )}
        </AnimatePresence>
    )
}

/**
 * En iPhone no hay app nativa: la web se instala desde Safari con
 * "Agregar a inicio". Este aviso enseña cómo hacerlo, sólo en iOS, sólo si
 * aún no está instalada, y no vuelve a salir en 14 días si lo cierran.
 * El panel admin no lo muestra.
 */
export default function IosInstallHint() {
    const pathname = usePathname() || '/'
    const [visible, setVisible] = useState(false)

    useEffect(() => {
        if (pathname.startsWith('/admin') || pathname.startsWith('/ssoma')) return
        if (!esIos() || estaInstalada()) return
        try {
            const ultimo = Number(localStorage.getItem(CLAVE) || 0)
            if (Date.now() - ultimo < DIAS_ENTRE_AVISOS * 86_400_000) return
        } catch { /* sin almacenamiento: mostrar igual */ }
        const t = setTimeout(() => setVisible(true), 1200)
        return () => clearTimeout(t)
    }, [pathname])

    const cerrar = () => {
        setVisible(false)
        try { localStorage.setItem(CLAVE, String(Date.now())) } catch { /* ignore */ }
    }

    return <IosInstallSheet open={visible} onClose={cerrar} />
}
