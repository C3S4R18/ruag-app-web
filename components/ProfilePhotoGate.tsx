'use client'

/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import { Camera, ImagePlus, Loader2, Check, SwitchCamera } from 'lucide-react'
import { EASE_IOS, Group, PrimaryButton, Row, SecondaryButton } from '@/components/worker/ios'
import PhotoEditor from './PhotoEditor'

/* ──────────────────────────────────────────────────────────────────────
 *  ProfilePhotoGate
 *
 *  Modal full-screen blocking. Aparece cuando el usuario no tiene
 *  `foto_perfil_url` en su ficha. Permite:
 *   1. Tomar foto con la cámara (getUserMedia)
 *   2. Elegir foto de la galería (input file)
 *  Sube a Supabase Storage (bucket worker-photos / {uid}/perfil.jpg) y
 *  guarda la URL pública en fichas.foto_perfil_url.
 *
 *  Estilo: hoja de iOS, mismos textos que ProfilePhotoScreen.kt de la app.
 * ──────────────────────────────────────────────────────────────────── */

interface ProfilePhotoGateProps {
    userId: string
    workerName: string
    onUploaded: (url: string) => void
    /** Si true, el usuario puede cerrar el modal sin subir (modo "editar"). */
    dismissible?: boolean
    /** Foto actual, para mostrarla al cambiarla. */
    currentUrl?: string | null
    onDismiss?: () => void
}

type Step = 'choose' | 'camera' | 'editing' | 'preview' | 'uploading' | 'done'

export default function ProfilePhotoGate({ userId, workerName, onUploaded, dismissible = false, onDismiss, currentUrl }: ProfilePhotoGateProps) {
    const supabase = createClient()
    const [step, setStep] = useState<Step>('choose')
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)
    const [previewBlob, setPreviewBlob] = useState<Blob | null>(null)
    const [rawBlob, setRawBlob] = useState<Blob | null>(null) // foto cruda antes del editor
    const [stream, setStream] = useState<MediaStream | null>(null)
    const [cameraError, setCameraError] = useState<string | null>(null)
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user')

    const videoRef = useRef<HTMLVideoElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    /* ── Cámara ── */
    const startCamera = async (mode: 'user' | 'environment' = facingMode) => {
        try {
            setCameraError(null)
            if (stream) stream.getTracks().forEach((t) => t.stop())
            const newStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 1280 } },
                audio: false,
            })
            setStream(newStream)
            setFacingMode(mode)
            if (videoRef.current) {
                videoRef.current.srcObject = newStream
                await videoRef.current.play().catch(() => null)
            }
        } catch (err: any) {
            setCameraError(err?.message ?? 'No se pudo acceder a la cámara')
            toast.error('Cámara no disponible', { description: 'Usa la opción de galería.' })
            setStep('choose')
        }
    }

    useEffect(() => {
        if (step === 'camera') startCamera()
        else if (stream) {
            stream.getTracks().forEach((t) => t.stop())
            setStream(null)
        }
        return () => {
            if (stream) stream.getTracks().forEach((t) => t.stop())
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [step])

    const captureFromCamera = () => {
        if (!videoRef.current) return
        const video = videoRef.current
        // Captura la imagen completa del video (sin crop) — el usuario
        // recorta luego en el editor.
        const w = video.videoWidth || 720
        const h = video.videoHeight || 720
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')!
        // Si es selfie, espejamos (para que coincida con lo que ve el usuario)
        if (facingMode === 'user') {
            ctx.translate(canvas.width, 0)
            ctx.scale(-1, 1)
        }
        ctx.drawImage(video, 0, 0, w, h)
        canvas.toBlob(
            (blob) => {
                if (!blob) return
                setRawBlob(blob)
                setStep('editing')
            },
            'image/jpeg',
            0.95,
        )
    }

    const handleFile = (file: File) => {
        // Llevamos el archivo crudo al editor sin pre-recortar.
        setRawBlob(file)
        setStep('editing')
    }

    const upload = async () => {
        if (!previewBlob) return
        setStep('uploading')
        try {
            const path = `${userId}/perfil.jpg`
            const { error: upErr } = await supabase.storage
                .from('worker-photos')
                .upload(path, previewBlob, {
                    contentType: 'image/jpeg',
                    upsert: true,
                    cacheControl: '3600',
                })
            if (upErr) throw upErr

            const { data: pub } = supabase.storage.from('worker-photos').getPublicUrl(path)
            // cache-bust
            const finalUrl = `${pub.publicUrl}?t=${Date.now()}`

            const { error: updErr } = await supabase
                .from('fichas')
                .update({ foto_perfil_url: finalUrl })
                .eq('user_id', userId)
            if (updErr) throw updErr

            setStep('done')
            toast.success('Foto guardada', { description: 'Tu foto de perfil se subió correctamente.' })
            // pequeño delay para mostrar el check
            setTimeout(() => onUploaded(finalUrl), 900)
        } catch (e: any) {
            toast.error('No se pudo subir la foto', { description: e?.message ?? 'Intenta nuevamente.' })
            setStep('preview')
        }
    }

    /* ── Render: hoja de iOS, mismos textos que la app ── */
    const inicial = (workerName || 'R').trim().charAt(0).toUpperCase()
    return (
        <div className="ios-ui fixed inset-0 z-[200]" role="dialog" aria-modal="true" aria-label="Tu foto de perfil">
            <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                transition={{ duration: 0.22, ease: EASE_IOS }}
                className="absolute inset-0 bg-ink/45"
            />
            <motion.section
                initial={{ y: '100%' }} animate={{ y: 0 }}
                transition={{ type: 'spring', damping: 40, stiffness: 380 }}
                className="absolute inset-x-0 bottom-0 top-[calc(12px+env(safe-area-inset-top))] mx-auto max-w-[640px] rounded-t-xl bg-bone flex flex-col"
            >
                <div className="pt-1.5 flex justify-center" aria-hidden><span className="w-9 h-[5px] rounded-full bg-[#C9CDD3]" /></div>
                <div className="grid grid-cols-[1fr_auto_1fr] items-center h-[50px] px-4 shrink-0">
                    {dismissible && onDismiss
                        ? <button type="button" onClick={onDismiss} className="justify-self-start min-h-[44px] text-[17px] text-ink">Cancelar</button>
                        : <span />}
                    <h2 className="text-[17px] font-semibold text-ink">Tu foto de perfil</h2>
                    <span />
                </div>

                <div className="flex-1 overflow-y-auto px-4 pb-[calc(24px+env(safe-area-inset-bottom))]">
                    <AnimatePresence mode="wait">
                        {step === 'choose' && (
                            <motion.div key="choose"
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}
                                transition={{ duration: 0.22, ease: EASE_IOS }}>
                                <div className="mt-4 flex flex-col items-center text-center">
                                    <span className="w-24 h-24 rounded-full overflow-hidden bg-graphite text-white text-[34px] font-semibold flex items-center justify-center">
                                        {currentUrl ? <img src={currentUrl} alt="Tu foto actual" className="w-full h-full object-cover" /> : inicial}
                                    </span>
                                    <h3 className="mt-4 text-[22px] leading-7 font-semibold text-ink">{dismissible ? 'Cambiar tu foto' : 'Antes de entrar'}</h3>
                                    <p className="mt-1.5 mx-4 text-[15px] leading-5 text-muted">Administración la usa para reconocerte en obra. Que se vea tu rostro de frente.</p>
                                </div>
                                <div className="mt-4 flex justify-center gap-2">
                                    {['De frente', 'Buena luz', 'Fondo claro'].map((t) => (
                                        <span key={t} className="h-7 px-3 rounded-full bg-paper text-[13px] font-medium text-graphite flex items-center">{t}</span>
                                    ))}
                                </div>
                                <Group className="mt-6">
                                    <Row icon={<Camera size={17} />} title="Tomar foto" subtitle="Usa la cámara ahora" onClick={() => setStep('camera')} />
                                    <Row icon={<ImagePlus size={17} />} title="Elegir de la galería" subtitle="JPG o PNG, hasta 10 MB" onClick={() => fileInputRef.current?.click()} />
                                </Group>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    capture="user"
                                    className="hidden"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0]
                                        if (f) handleFile(f)
                                        e.target.value = ''
                                    }}
                                />
                                <p className="mt-2 px-4 text-[13px] leading-[18px] text-muted">Tu foto solo la ve el administrador.</p>
                            </motion.div>
                        )}

                        {step === 'camera' && (
                            <motion.div key="camera" className="mt-2 space-y-4"
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                                <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-ink">
                                    <video
                                        ref={videoRef}
                                        playsInline
                                        muted
                                        className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
                                    />
                                    {/* Guía del rostro */}
                                    <div className="absolute inset-6 rounded-full border-2 border-white/50 pointer-events-none" />
                                    {cameraError && (
                                        <div className="absolute inset-0 flex items-center justify-center text-white text-[15px] p-6 text-center">{cameraError}</div>
                                    )}
                                </div>
                                <div className="flex gap-3">
                                    <SecondaryButton className="!w-auto flex-1" onClick={() => setStep('choose')}>Volver</SecondaryButton>
                                    <button type="button" onClick={() => startCamera(facingMode === 'user' ? 'environment' : 'user')} aria-label="Cambiar de cámara"
                                        className="ios-press w-[50px] h-[50px] shrink-0 rounded-[14px] bg-paper border border-mist text-ink flex items-center justify-center">
                                        <SwitchCamera size={20} />
                                    </button>
                                </div>
                                <PrimaryButton onClick={captureFromCamera}>Tomar foto</PrimaryButton>
                            </motion.div>
                        )}

                        {step === 'editing' && rawBlob && (
                            <motion.div key="editing" className="mt-2"
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                                <PhotoEditor
                                    sourceBlob={rawBlob}
                                    onCancel={() => {
                                        setRawBlob(null)
                                        setStep('choose')
                                    }}
                                    onDone={(blob, url) => {
                                        setPreviewBlob(blob)
                                        setPreviewUrl(url)
                                        setStep('preview')
                                    }}
                                />
                            </motion.div>
                        )}

                        {(step === 'preview' || step === 'uploading') && previewUrl && (
                            <motion.div key="preview" className="mt-2 space-y-4"
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                                <div className="mx-auto w-64 max-w-full aspect-square rounded-full overflow-hidden bg-paper relative">
                                    <img src={previewUrl} alt="Vista previa de tu foto" className="w-full h-full object-cover" />
                                    {step === 'uploading' && (
                                        <div className="absolute inset-0 bg-ink/55 flex flex-col items-center justify-center text-white">
                                            <Loader2 className="animate-spin mb-2" size={28} />
                                            <p className="text-[15px] font-semibold">Subiendo…</p>
                                        </div>
                                    )}
                                </div>
                                {step === 'preview' && (
                                    <>
                                        <PrimaryButton onClick={upload}>Usar esta foto</PrimaryButton>
                                        <div className="flex gap-3">
                                            {rawBlob && <SecondaryButton className="!w-auto flex-1" onClick={() => setStep('editing')}>Encuadrar</SecondaryButton>}
                                            <SecondaryButton className="!w-auto flex-1" onClick={() => {
                                                setPreviewUrl(null)
                                                setPreviewBlob(null)
                                                setRawBlob(null)
                                                setStep('choose')
                                            }}>Elegir otra</SecondaryButton>
                                        </div>
                                    </>
                                )}
                            </motion.div>
                        )}

                        {step === 'done' && (
                            <motion.div key="done" className="flex flex-col items-center text-center py-10"
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.22, ease: EASE_IOS }}>
                                <span className="w-16 h-16 rounded-full bg-mint-soft text-mint-deep flex items-center justify-center"><Check size={32} strokeWidth={2.6} /></span>
                                <p className="mt-4 text-[20px] font-semibold text-ink">Foto guardada</p>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </motion.section>
        </div>
    )
}
