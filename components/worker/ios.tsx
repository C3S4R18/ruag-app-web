'use client'

/* ──────────────────────────────────────────────────────────────────────
 *  Piezas del portal del trabajador con estilo iPhone (rediseño 11.0).
 *  Mismas reglas que la app Android (docs/design/ruag-digital.md del repo
 *  Android): tinta para actuar, menta solo para estado, listas agrupadas,
 *  sin mayúsculas sostenidas, toque mínimo de 44 px.
 * ──────────────────────────────────────────────────────────────────── */

import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { useIsNavidad } from '@/components/Seasonal'

export const EASE_IOS = [0.23, 1, 0.32, 1] as const

/** `claro`: texto blanco sobre la banda de Navidad. */
export function LargeTitle({ children, subtitle, claro = false, className = '' }: { children: ReactNode; subtitle?: ReactNode; claro?: boolean; className?: string }) {
  return (
    <div className={`pt-1 pb-2 ${className}`}>
      <h1 className={`text-[34px] leading-[41px] font-semibold tracking-[-0.4px] ${claro ? 'text-white' : 'text-ink'}`}>{children}</h1>
      {subtitle && <p className={`text-[15px] leading-5 ${claro ? 'text-white/90' : 'text-muted'}`}>{subtitle}</p>}
    </div>
  )
}

/** Rótulo de sección. className reemplaza el margen superior (por defecto mt-6). */
export function SectionLabel({ children, className = 'mt-6' }: { children: ReactNode; className?: string }) {
  return <h2 className={`mb-1.5 px-4 text-[13px] leading-[18px] font-medium text-muted ${className}`}>{children}</h2>
}

export function Group({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl bg-paper overflow-hidden ${className}`}>{children}</div>
}

type Tone = 'neutral' | 'amber' | 'coral' | 'mint' | 'ink' | 'navidad'
const CHIP: Record<Tone, string> = {
  neutral: 'bg-linen text-graphite',
  amber: 'bg-amber-soft text-amber-ink',
  coral: 'bg-coral-soft text-coral',
  mint: 'bg-mint-soft text-mint-deep',
  ink: 'bg-ink text-white',
  navidad: 'bg-navidad-soft text-navidad',
}

export function IconChip({ children, tone = 'neutral', round = false }: { children: ReactNode; tone?: Tone; round?: boolean }) {
  return (
    <span className={`w-8 h-8 shrink-0 flex items-center justify-center ${round ? 'rounded-full' : 'rounded-lg'} ${CHIP[tone]}`}>
      {children}
    </span>
  )
}

/** Fila de lista agrupada. Sin onClick se dibuja como fila estática. */
export function Row({
  icon, tone = 'neutral', title, subtitle, subtitleClass = 'text-muted', trailing, onClick, chevron = true, badge, id,
}: {
  icon?: ReactNode; tone?: Tone; title: ReactNode; subtitle?: ReactNode; subtitleClass?: string
  trailing?: ReactNode; onClick?: () => void; chevron?: boolean; badge?: number; id?: string
}) {
  const body = (
    <>
      {icon && <IconChip tone={tone}>{icon}</IconChip>}
      <span className="ios-row-body flex-1 min-w-0 self-stretch flex items-center gap-2 -mr-4 pr-4">
        <span className="flex-1 min-w-0 py-2.5">
          <span className="block text-[17px] leading-[22px] text-ink">{title}</span>
          {subtitle && <span className={`block text-[13px] leading-[18px] ${subtitleClass}`}>{subtitle}</span>}
        </span>
        {badge ? <Badge count={badge} /> : null}
        {trailing}
        {onClick && chevron && <ChevronRight size={18} strokeWidth={2.4} className="text-ash shrink-0" aria-hidden />}
      </span>
    </>
  )
  const cls = 'ios-row w-full min-h-[56px] flex items-center gap-3 px-4 text-left bg-transparent'
  if (!onClick) return <div id={id} className={cls}>{body}</div>
  return (
    <button id={id} type="button" onClick={onClick} className={`${cls} ios-press active:bg-linen/70`}>
      {body}
    </button>
  )
}

export function Badge({ count, className = '' }: { count: number; className?: string }) {
  if (!count) return null
  return (
    <span className={`min-w-[20px] h-5 px-1.5 rounded-full bg-coral text-white text-[12px] leading-5 font-semibold text-center tnum ${className}`}>
      {count > 99 ? '99+' : count}
    </span>
  )
}

export function PrimaryButton({ children, onClick, disabled, loading, className = '', type = 'button' }: {
  children: ReactNode; onClick?: () => void; disabled?: boolean; loading?: boolean; className?: string; type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`ios-press h-[50px] w-full rounded-[14px] bg-ink text-white text-[17px] font-semibold flex items-center justify-center gap-2 disabled:opacity-45 ${className}`}
    >
      {loading ? <span className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" aria-label="Cargando" /> : children}
    </button>
  )
}

export function SecondaryButton({ children, onClick, className = '' }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`ios-press h-[50px] w-full rounded-[14px] bg-paper border border-mist text-ink text-[17px] font-semibold flex items-center justify-center gap-2 ${className}`}
    >
      {children}
    </button>
  )
}

export function ProgressBar({ value, className = '' }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className={`h-1.5 rounded-full bg-mist-soft overflow-hidden ${className}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div
        className="h-full rounded-full bg-mint-deep"
        initial={false}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.3, ease: EASE_IOS }}
      />
    </div>
  )
}

export type TabItem<K extends string> = { key: K; label: string; icon: ReactNode; badge?: number; id?: string }

/** Barra de pestañas translúcida de iOS, con la zona segura de la barra de inicio. */
export function TabBar<K extends string>({ items, active, onSelect }: { items: TabItem<K>[]; active: K; onSelect: (k: K) => void }) {
  const activo = useIsNavidad() ? 'text-navidad-ink font-semibold' : 'text-ink font-semibold'
  return (
    <nav
      aria-label="Secciones"
      className="ios-blur fixed inset-x-0 bottom-0 z-40 border-t-[0.5px] border-ink/20 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto max-w-[640px] grid h-[49px]" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((it) => {
          const on = it.key === active
          return (
            <button
              key={it.key}
              id={it.id}
              type="button"
              onClick={() => onSelect(it.key)}
              aria-current={on ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] leading-[13px] ${on ? activo : 'text-muted font-medium'}`}
            >
              <span className="relative">
                {it.icon}
                {it.badge ? <Badge count={it.badge} className="absolute -top-1.5 -right-3 border-2 border-[#F9F9FA]" /> : null}
              </span>
              {it.label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

/**
 * Hoja tipo iOS: sube desde abajo con asa, "Cancelar" a la izquierda y la
 * acción a la derecha. Se cierra tocando el fondo o con Escape.
 */
export function Sheet({
  open, onClose, title, cancelLabel = 'Cerrar', action, children, fullHeight = false,
}: {
  open: boolean; onClose: () => void; title: string; cancelLabel?: string
  action?: { label: string; onClick: () => void; disabled?: boolean; loading?: boolean }
  children: ReactNode; fullHeight?: boolean
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="ios-ui fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={title}
          onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
          <motion.div
            className="absolute inset-0 bg-ink/45"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_IOS }}
            onClick={onClose}
          />
          <motion.section
            className={`absolute inset-x-0 bottom-0 mx-auto max-w-[640px] rounded-t-xl bg-bone flex flex-col ${fullHeight ? 'top-[calc(12px+env(safe-area-inset-top))]' : 'max-h-[calc(100dvh-12px-env(safe-area-inset-top))]'}`}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 40, stiffness: 380 }}
          >
            <div className="pt-1.5 flex justify-center" aria-hidden><span className="w-9 h-[5px] rounded-full bg-[#C9CDD3]" /></div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center h-[50px] px-4 shrink-0">
              <button type="button" onClick={onClose} className="justify-self-start min-h-[44px] text-[17px] text-ink">{cancelLabel}</button>
              <h2 className="text-[17px] font-semibold text-ink">{title}</h2>
              {action ? (
                <button type="button" onClick={action.onClick} disabled={action.disabled || action.loading}
                  className="justify-self-end min-h-[44px] text-[17px] font-semibold text-ink disabled:text-ash">
                  {action.loading ? 'Guardando…' : action.label}
                </button>
              ) : <span />}
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-[calc(24px+env(safe-area-inset-bottom))]">{children}</div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  )
}

/** Menú de acciones de iOS (con "Cancelar" aparte). */
export function ActionSheet({
  open, onClose, title, message, actions,
}: {
  open: boolean; onClose: () => void; title?: string; message?: string
  actions: { label: string; onClick: () => void; destructive?: boolean }[]
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="ios-ui fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label={title || 'Opciones'}
          onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
          <motion.div className="absolute inset-0 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE_IOS }} onClick={onClose} />
          <motion.div
            className="absolute inset-x-2 bottom-[calc(8px+env(safe-area-inset-bottom))] mx-auto max-w-[620px] flex flex-col gap-2"
            initial={{ y: '110%' }} animate={{ y: 0 }} exit={{ y: '110%' }}
            transition={{ type: 'spring', damping: 40, stiffness: 420 }}
          >
            <div className="rounded-[14px] bg-white overflow-hidden text-center">
              {(title || message) && (
                <div className="px-4 pt-3.5 pb-3">
                  {title && <p className="text-[13px] leading-[18px] font-semibold text-muted">{title}</p>}
                  {message && <p className="text-[13px] leading-[18px] text-muted">{message}</p>}
                </div>
              )}
              {actions.map((a, i) => (
                <button key={a.label} type="button" onClick={a.onClick}
                  className={`w-full h-[57px] text-[20px] ${a.destructive ? 'text-coral' : 'text-ink'} ${i > 0 || title || message ? 'border-t-[0.5px] border-[#D5D8DD]' : ''} active:bg-linen`}>
                  {a.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={onClose} className="h-[57px] rounded-[14px] bg-white text-[20px] font-semibold text-ink active:bg-linen">Cancelar</button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

/** Fila de formulario agrupado de iOS: etiqueta opcional a la izquierda y el campo. */
export function Field({ label, labelWidth = 96, trailing, ...input }: {
  label?: string; labelWidth?: number; trailing?: ReactNode
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="ios-row flex pl-4">
      <span className={`ios-row-body flex-1 min-w-0 min-h-[52px] flex items-center gap-3 ${trailing ? 'pr-1' : 'pr-4'}`}>
        {label && <span className="shrink-0 text-[17px] text-ink" style={{ width: labelWidth }}>{label}</span>}
        <input {...input} aria-label={label ? undefined : input.placeholder}
          className="flex-1 min-w-0 h-[52px] bg-transparent outline-none text-[17px] text-ink placeholder:text-hint" />
        {trailing}
      </span>
    </label>
  )
}

/** Control segmentado de iOS (dos o tres opciones). */
export function Segmented({ options, value, onChange, label }: {
  options: string[]; value: number; onChange: (i: number) => void; label: string
}) {
  return (
    <div role="tablist" aria-label={label} className="relative grid h-9 p-0.5 rounded-[9px] bg-mist-soft"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      <motion.span aria-hidden className="absolute top-0.5 bottom-0.5 left-0.5 rounded-[7px] bg-paper shadow-[0_1px_3px_rgba(17,20,24,0.12)]"
        style={{ width: `calc((100% - 4px) / ${options.length})` }}
        initial={false} animate={{ x: `${value * 100}%` }} transition={{ type: 'spring', damping: 40, stiffness: 500 }} />
      {options.map((o, i) => (
        <button key={o} type="button" role="tab" aria-selected={i === value} onClick={() => onChange(i)}
          className={`relative z-10 text-[13px] leading-[18px] tnum ${i === value ? 'font-semibold text-ink' : 'font-medium text-muted'}`}>
          {o}
        </button>
      ))}
    </div>
  )
}

/** Estado vacío: ícono, título y una línea de ayuda. */
export function EmptyState({ icon, tone = 'neutral', title, body }: { icon: ReactNode; tone?: Tone; title: string; body: string }) {
  return (
    <div className="rounded-xl bg-paper px-6 py-8 flex flex-col items-center text-center">
      <span className={`w-12 h-12 rounded-full flex items-center justify-center ${CHIP[tone]}`}>{icon}</span>
      <p className="mt-3 text-[17px] leading-[22px] font-semibold text-ink">{title}</p>
      <p className="mt-1 text-[15px] leading-5 text-muted">{body}</p>
    </div>
  )
}
