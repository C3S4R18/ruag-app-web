'use client'

/**
 * Selector de Obra / Centro de Costo desde la lista maestra (public.obras).
 *
 *  - Lista cargada una sola vez al montar.
 *  - Buscador por número de CC o por nombre (case-insensitive, sin tildes).
 *  - Solo se puede SELECCIONAR de la lista: no se permite texto libre,
 *    para evitar los duplicados que ya tenía la BD.
 *  - Estilo coherente con los inputs del wizard.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { ChevronDown, Search, Check, Loader2, Building2, X } from 'lucide-react'

type Obra = { id: string; numero: string; nombre: string }

const normalize = (s: string) =>
    s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export default function ObraSelect({
    label = 'Obra o proyecto',
    value,
    onChange,
    required = false,
    disabled = false,
    className = '',
}: {
    label?: string
    value: string | null | undefined
    onChange: (val: string) => void
    required?: boolean
    disabled?: boolean
    className?: string
}) {
    const supabase = useMemo(() => createClient(), [])
    const [obras, setObras] = useState<Obra[]>([])
    const [loading, setLoading] = useState(true)
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')
    const containerRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        let cancelled = false
        ;(async () => {
            const { data, error } = await supabase
                .from('obras')
                .select('id, numero, nombre')
                .order('numero', { ascending: false })
            if (cancelled) return
            if (!error && data) {
                setObras(data as Obra[])
            }
            setLoading(false)
        })()
        return () => { cancelled = true }
    }, [supabase])

    useEffect(() => {
        if (!open) return
        const handler = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false)
            }
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [open])

    useEffect(() => {
        if (open) setTimeout(() => inputRef.current?.focus(), 60)
        else setQuery('')
    }, [open])

    const filtered = useMemo(() => {
        const q = normalize(query.trim())
        if (!q) return obras
        return obras.filter(o => normalize(`${o.numero} ${o.nombre}`).includes(q))
    }, [obras, query])

    const selected = obras.find(o => o.nombre === value)
    const isMissing = !!value && !selected   // texto antiguo que no está en la lista maestra

    return (
        <div className={className} ref={containerRef}>
            <span className="flex items-center justify-between mb-1.5 pl-1 text-[13px] leading-[18px] font-medium text-muted">
                <span>{label}{required && <span className="text-coral"> *</span>}</span>
                {isMissing && <span className="text-amber-ink">No está en la lista</span>}
            </span>

            <button
                type="button"
                disabled={disabled}
                onClick={() => setOpen(v => !v)}
                className={`w-full h-12 px-3.5 rounded-[10px] border outline-none text-[17px] text-left flex items-center justify-between gap-2 ${
                    disabled
                        ? 'bg-linen text-muted border-transparent cursor-not-allowed'
                        : selected
                            ? 'bg-bone border-mist text-ink'
                            : isMissing
                                ? 'bg-amber-soft border-amber-ink/30 text-amber-ink'
                                : 'bg-bone border-mist text-hint'
                } ${open ? 'border-ink bg-paper' : ''}`}
            >
                <div className="flex items-center gap-2.5 min-w-0">
                    <Building2 size={16} className="shrink-0 text-ash"/>
                    {selected ? (
                        <span className="truncate"><span className="font-mono text-[13px] text-muted mr-1.5">{selected.numero}</span>{selected.nombre}</span>
                    ) : value ? (
                        <span className="truncate">{value}</span>
                    ) : (
                        <span>Selecciona la obra…</span>
                    )}
                </div>
                <ChevronDown size={16} className={`shrink-0 text-ash transition-transform ${open ? 'rotate-180' : ''}`}/>
            </button>

            {open && (
                <div className="relative">
                    <div className="absolute top-2 left-0 right-0 z-50 bg-paper rounded-xl shadow-[0_12px_32px_rgba(17,20,24,0.16)] border border-mist overflow-hidden">
                        <div className="p-2 border-b-[0.5px] border-mist">
                            <div className="relative">
                                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                                <input
                                    ref={inputRef}
                                    type="text"
                                    value={query}
                                    onChange={e => setQuery(e.target.value)}
                                    placeholder="Buscar por número o nombre…"
                                    className="w-full h-10 pl-9 pr-9 rounded-[10px] bg-bone border border-transparent text-[17px] text-ink placeholder:text-hint outline-none focus:border-ink"
                                />
                                {query && (
                                    <button type="button" onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-100">
                                        <X size={12} className="text-slate-400"/>
                                    </button>
                                )}
                            </div>
                        </div>
                        <div className="max-h-[280px] overflow-y-auto">
                            {loading ? (
                                <div className="p-6 flex items-center justify-center gap-2 text-muted text-[15px]">
                                    <Loader2 size={14} className="animate-spin"/> Cargando obras…
                                </div>
                            ) : filtered.length === 0 ? (
                                <div className="p-6 text-center text-[15px] text-muted">
                                    <p className="font-semibold text-ink">Sin resultados</p>
                                    <p className="mt-1">Si tu obra no aparece, pide al admin que la agregue a la lista maestra.</p>
                                </div>
                            ) : (
                                filtered.map(o => {
                                    const isSel = o.nombre === value
                                    return (
                                        <button
                                            key={o.id}
                                            type="button"
                                            onClick={() => { onChange(o.nombre); setOpen(false) }}
                                            className={`w-full min-h-[44px] text-left px-3 py-2.5 flex items-center justify-between gap-3 active:bg-linen ${isSel ? 'bg-linen' : ''}`}
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <span className="font-mono text-[13px] text-muted shrink-0">{o.numero}</span>
                                                <span className="text-[17px] text-ink truncate">{o.nombre}</span>
                                            </div>
                                            {isSel && <Check size={16} className="text-ink shrink-0"/>}
                                        </button>
                                    )
                                })
                            )}
                        </div>
                        <div className="px-3 py-2 border-t-[0.5px] border-mist text-[13px] text-muted">
                            {obras.length} obras en la lista maestra
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
