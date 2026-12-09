'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import FichaForm from '@/components/FichaForm'
import ChatSystem from '@/components/ChatSystem'
import { SUPPORT_PWA_URL } from '@/components/SupportButton'
import { IosInstallSheet, esIos, estaInstalada } from '@/components/IosInstallHint'
import WorkerTour, { TOUR_VISTO } from '@/components/WorkerTour'
import { PumpkinIcon, useIsHalloween, useIsNavidad } from '@/components/Seasonal'
import { BandaNavidad, EscenaNavidad, Adorno } from '@/components/worker/Navidad'
import {
  Bell, FileText, ChevronRight, Lock, CheckCircle, Save, X, Loader2, Eye, Home, Download,
  FileCheck, Folder, ExternalLink, FileWarning, ChevronLeft, PenLine, BookOpen, Check,
  ClipboardCheck, User, UserCog, HelpCircle, LifeBuoy, SquarePlus, ChevronDown, Compass
} from 'lucide-react'
import ProfilePhotoGate from '@/components/ProfilePhotoGate'
import { LargeTitle, SectionLabel, Group, Row, ProgressBar, TabBar, Sheet, ActionSheet, Field, Segmented, EmptyState, PrimaryButton, SecondaryButton, EASE_IOS } from '@/components/worker/ios'
import { getExpiryInfo, antecedentesNombre, extractDocDates, formatDate } from '@/utils/docExpiry'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'

// --- IMPORTS DE DOCUMENTOS VISUALES (SSOMA + RRHH) ---
import { CargoRisstPrintable } from '@/components/CargoRisstPrintable'  
import { RegistroCapacitacionPrintable } from '@/components/RegistroCapacitacionPrintable'
import { EntregaEppPrintable } from '@/components/EntregaEppPrintable'
import { ActaEntregaIpercPrintable } from '@/components/ActaEntregaIpercPrintable'
import { InduccionHombreNuevoPrintable } from '@/components/InduccionHombreNuevoPrintable'
import { ActaDerechoSaberPrintable } from '@/components/ActaDerechoSaberPrintable'
import { FichaSintomatologicaPrintable } from '@/components/FichaSintomatologicaPrintable'
import { ActaAcatamientoPrintable } from '@/components/ActaAcatamientoPrintable'
import { ActaEntregaResultadosEmoPrintable } from '@/components/ActaEntregaResultadosEmoPrintable'
import { CargoRecomendacionesPrintable } from '@/components/CargoRecomendacionesPrintable'
// RRHH
import { CargoRitPrintable } from '@/components/CargoRitPrintable'
import { CargoPoliticaPrevencionPrintable } from '@/components/CargoPoliticaPrevencionPrintable'

// --- CONFIGURACIÓN DE CONTENIDO (TEXTO PARA CHECKLISTS) ---
const DOC_CONTENT: Record<string, string[]> = {
    // SSOMA
    risst: [], 
    capacitacion: [
        "Inducción",
        "Charla de seguridad",
        "Entrenamiento",
        "Simulacro de emergencia",
        "Capacitación"
    ],
    epp: [],
    iperc: [],
    induccion: [
        "Política de Seguridad y Salud en el Trabajo.",
        "Organización del sistema de gestión.",
        "Reglamento interno de SST.",
        "Derecho y obligaciones.",
        "Conceptos básicos de SST.",
        "Reglas de Tránsito.",
        "Trabajos de alto riesgo.",
        "Código de Colores.",
        "Sustancias peligrosas.",
        "Respuesta ante emergencias.",
        "EPPs."
    ],
    acta_derecho: [
        "Ley de Accidentes del trabajo y Enfermedades profesionales; Ley 29783; RM 480-2008-SA",
        "Reglamento Interno de Seguridad.",
        "Políticas de Seguridad y Salud Ocupacional y Medio Ambiente.",
        "Organización del sistema de gestión de la seguridad y salud en el trabajo en la obra.",
        "Derechos y obligaciones de los/las trabajadores/as y supervisores/as.",
        "Conceptos básicos de seguridad y salud en el trabajo.",
        "Reglas de tránsito (de ser aplicable a la obra).",
        "Conceptos básicos de seguridad y salud en el trabajo (Repaso).",
        "Plan de Seguridad y Salud Ocupacional, Plan de Prevención Ambiental.",
        "Reconocimiento del área de trabajo.",
        "Elementos de protección personal, tipos requeridos, manejo correcto, obligatoriedad y protecciones colectivas.",
        "Control de Emergencias, Incendios, Uso de Extintores, Primeros Auxilios, Atención de lesionados.",
        "Procedimiento Trabajo en Altura, Procedimientos de Trabajo Seguro, uso correcto de arnés de seguridad.",
        "Superficies de Trabajo; andamios, escaleras, plataformas, elevadores de personas, etc.",
        "Manejo de materiales; maniobras, trabajo con equipos de levante (Tirford, tecles, estrobos, etc.).",
        "Riesgos eléctricos, equipos energizados.",
        "Esmeril angular; uso seguro.",
        "Oxicorte; uso, riesgos y medidas preventivas.",
        "Cilindros de Gases Comprimidos; manejo, almacenamiento y transporte.",
        "Trabajos de soldadura.",
        "Excavaciones, Entibaciones, Fortificaciones y Taludes.",
        "Vaciado de Concreto.",
        "Housekeeping (Orden y Aseo).",
        "Código de colores y señalización.",
        "Exposición a Ruidos, polvo y vibraciones.",
        "Desplazamientos por áreas de trabajo.",
        "Higiene Personal, Recomendaciones.",
        "Control, manejo, uso y transporte de sustancias peligrosas.",
        "Sistemas de bloqueos y uso de Tarjeta de Seguridad.",
        "Procedimiento Operacional de Equipos, Maquinarias y Herramientas, uso de canastillo.",
        "Combustibles; manejo, almacenamiento y transporte.",
        "Cambio de conducta, autocuidado, reconocimiento, sanciones, contacto personal.",
        "Prohibición de ingreso al Proyecto bajo la influencia de alcohol y/o drogas.",
        "Identificación de Aspectos e Impactos Ambientales.",
        "Sobre Riesgos Ambientales, Manejo de residuos.",
        "Equipos Radioactivos.",
        "Preparación y respuesta ante emergencias.",
        "Trabajos de alto riesgo."
    ],
    // RRHH
    cargo_rit: [],
    cargo_politica_prevencion: []
}

const EPP_ITEMS = [
    "BARBIQUEJO",
    "BOTAS CON PUNTA DE ACERO",
    "CASCO DE SEGURIDAD",
    "POLO",
    "CHALECO REFLEXIVO DE SEGURIDAD",
    "LENTES CLAROS DE SEGURIDAD",
    "LENTES OSCUROS",
    "TAPONES AUDITIVOS",
    "GUANTES ANTICORTE NIVEL 5",
    "GUANTES DE CUERO",
    "GUANTES DE JEBE",
    "GUANTES PARA SOLDAR",
    "CARETA O PROTECTOR FACIAL",
    "MASCARILLA DESECHABLE",
    "RESPIRADOR DOBLE VIA",
    "RESPIRADOR DE UNA VIA",
    "ESCARPINES",
    "MANDIL DE SOLDADURA",
    "ZAPATOS DIELECTRICOS",
    "OVEROL O UNIFORME",
    "OTROS"
]

const DOCS_WITH_MANUAL_FIELDS = new Set(['epp', 'capacitacion', 'ficha_covid', 'acta_acatamiento', 'acta_emo', 'rec_sst'])

const COVID_RISK_FIELDS = [
    'risk_mayor_65',
    'risk_cancer',
    'risk_renal',
    'risk_pulmonar',
    'risk_cardiaca',
    'risk_dm',
    'risk_obesidad',
    'risk_inmuno',
    'risk_trasplante',
    'risk_cerebro',
    'risk_hipertension',
    'risk_down',
    'risk_embarazo',
    'risk_vih',
    'risk_otros',
]

const COVID_SYMPTOM_FIELDS = ['symptom_1', 'symptom_2', 'symptom_3', 'symptom_4', 'symptom_5']
const EMPTY_DOC_CONTENT: string[] = []
const EMPTY_DOC_DATA: Record<string, any> = {}

function buildDocumentFormState(docId: string, existingData: Record<string, any> = {}): Record<string, string> {
    if (docId === 'epp') {
        const state: Record<string, string> = {
            obra: existingData.obra || '',
            responsable_nombre: existingData.responsable_nombre || '',
            responsable_cargo: existingData.responsable_cargo || '',
            responsable_fecha: existingData.responsable_fecha || '',
            responsable_firma_texto: existingData.responsable_firma_texto || '',
        }
        EPP_ITEMS.forEach((_, rowIndex) => {
            for (let delivery = 1; delivery <= 4; delivery += 1) {
                state[`epp_${rowIndex}_delivery_${delivery}_date`] = existingData[`epp_${rowIndex}_delivery_${delivery}_date`] || ''
            }
        })
        return state
    }

    if (docId === 'capacitacion') {
        return {
            cantidad_trabajadores: existingData.cantidad_trabajadores || '',
            otros_detalle: existingData.otros_detalle || '',
            lugar: existingData.lugar || '',
            tema: existingData.tema || '',
            fecha: existingData.fecha || '',
            hora_inicio: existingData.hora_inicio || '',
            hora_fin: existingData.hora_fin || '',
            total_horas: existingData.total_horas || '',
            capacitador_nombre: existingData.capacitador_nombre || '',
            capacitador_firma_texto: existingData.capacitador_firma_texto || '',
            observaciones: existingData.observaciones || '',
            responsable_nombre: existingData.responsable_nombre || '',
            responsable_cargo: existingData.responsable_cargo || '',
            responsable_fecha: existingData.responsable_fecha || '',
            responsable_firma_texto: existingData.responsable_firma_texto || '',
        }
    }

    if (docId === 'ficha_covid') {
        const state: Record<string, string> = {
            area_trabajo: existingData.area_trabajo || '',
            direccion_domicilio: existingData.direccion_domicilio || '',
            celular: existingData.celular || '',
            medicacion_toma: existingData.medicacion_toma === true || existingData.medicacion_toma === 'si' ? 'si' : 'no',
            medicacion_detalle: existingData.medicacion_detalle || '',
            grupo_riesgo: existingData.grupo_riesgo === true || existingData.grupo_riesgo === 'si' ? 'si' : 'no',
            vacunas_dosis: existingData.vacunas_dosis || '',
            fecha_documento: existingData.fecha_documento || '',
        }
        COVID_SYMPTOM_FIELDS.forEach((field) => {
            state[field] = existingData[field] === true || existingData[field] === 'si' ? 'si' : 'no'
        })
        COVID_RISK_FIELDS.forEach((field) => {
            state[field] = existingData[field] === true || existingData[field] === 'si' ? 'si' : 'no'
        })
        return state
    }

    if (docId === 'acta_emo') {
        return {
            cargo: existingData.cargo || '',
            area: existingData.area || '',
            sede_obra: existingData.sede_obra || '',
            fecha_evaluacion: existingData.fecha_evaluacion || '',
            fecha_documento: existingData.fecha_documento || '',
            medico_ocupacional: existingData.medico_ocupacional || '',
        }
    }

    if (docId === 'acta_acatamiento' || docId === 'rec_sst') {
        return {
            fecha_documento: existingData.fecha_documento || '',
        }
    }

    return {}
}

function buildDocumentPayload(docId: string, checklistState: Record<string, boolean>, formState: Record<string, string>, existingData: Record<string, any> = {}) {
    const payload: Record<string, any> = { ...existingData }

    Object.keys(payload).forEach((key) => {
        if (key.startsWith('topic_')) delete payload[key]
    })

    const content = DOC_CONTENT[docId] || []
    content.forEach((_, idx) => {
        payload[`topic_${idx}`] = !!checklistState[`topic_${idx}`]
    })

    if (DOCS_WITH_MANUAL_FIELDS.has(docId)) {
        Object.entries(formState).forEach(([key, value]) => {
            payload[key] = value
        })
    }

    if (Object.keys(payload).length === 0) {
        payload.signed = true
    }

    return payload
}

// --- ETIQUETAS DE DOCUMENTOS (FIRMA DIGITAL) ---
const DOC_LABELS_SSOMA: Record<string, string> = {
    risst: "Cargo RISST",
    capacitacion: "Registro Capacitación",
    induccion: "Inducción Hombre Nuevo",
    epp: "Entrega de EPPs",
    acta_derecho: "Acta Derecho a Saber",
    iperc: "Entrega IPERC",
    ficha_covid: "Ficha Sintomatológica",
    acta_acatamiento: "Acta de Acatamiento",
    acta_emo: "Acta de Entrega de Resultados EMO",
    rec_sst: "Cargo de Entrega de Recomendaciones"
}

const DOC_LABELS_SSOMA_CLEAN: Record<string, string> = {
    risst: "Cargo RISST",
    capacitacion: "Registro Capacitacion",
    induccion: "Induccion Hombre Nuevo",
    epp: "Entrega de EPPs",
    acta_derecho: "Acta Derecho a Saber",
    iperc: "Entrega IPERC",
    ficha_covid: "Ficha Sintomatologica",
    acta_acatamiento: "Acta de Acatamiento",
    acta_emo: "Acta de Entrega de Resultados EMO",
    rec_sst: "Cargo de Entrega de Recomendaciones",
}

const DOC_LABELS_RRHH: Record<string, string> = {
    cargo_rit: "Cargo Reglamento Interno (RIT)",
    cargo_politica_prevencion: "Cargo Política Prevención",
}

// --- NUEVA CONFIGURACIÓN: DOCUMENTOS SUBIDOS POR ADMIN (SOLO LECTURA/DESCARGA) ---
const SSOMA_UPLOADS_CONFIG = [
    { id: 'cap_iperc', label: 'CAPACITACIÓN IPERC' },
    { id: 'cap_pets', label: 'CAPACITACIÓN PETS' },
    { id: 'acta_saber', label: 'ACTA DERECHO A SABER' },
    { id: 'entre_epp', label: 'ENTREGA EPP' },
    { id: 'reg_induccion', label: 'REGISTRO DE INDUCCIÓN' },
    { id: 'dif_pol_sst', label: 'DIFUSIÓN POLITICA DE SST' },
    { id: 'cap_hostigamiento', label: 'CAPACITACIÓN HOSTIGAMIENTO SEXUAL' },
    { id: 'reg_risst', label: 'REGISTRO RISST' },
    { id: 'camo', label: 'CAMO' },
    { id: 'cap_covid', label: 'CAPACITACIÓN PLAN COVID' },
    { id: 'acta_iperc', label: 'ACTA IPERC' },
]

// --- LISTA DE CLAVES DE DESCARGA OBLIGATORIA ---
const MANDATORY_DOWNLOADS: Record<string, {file: string, label: string}> = {
    'risst_pdf_download': { file: 'REGLAMENTO INTERNO DE SEGURIDAD.pdf', label: 'Reglamento Interno RISST' },
    'rit_pdf_download': { file: 'REGLAMENTO INTERNO DE TRABAJO.pdf', label: 'Reglamento Interno de Trabajo' },
    'hostigamiento_pdf_download': { file: 'POLITICA DE HOSTIGAMIENTO SEXUAL.pdf', label: 'Política de Hostigamiento' },
    'beneficiarios_pdf_download': { file: 'DECLARACION DE BENEFICIARIOS_VIDA LEY_2019.pdf', label: 'Declaración Beneficiarios Vida Ley' },
    'calidad_pdf_download': { file: 'POLITICA DE CALIDAD.pdf', label: 'Política de Calidad' },
    'etica_pdf_download': { file: 'CODIGO DE ETICA Y CONDUCTA.pdf', label: 'Código de Ética y Conducta' },
    'antisoborno_pdf_download': { file: 'POLITICA ANTISOBORNO Y ANTICORRUPCIÓN.pdf', label: 'Política Antisoborno' }
}

const shouldPromptMandatoryDownload = (docState: any) => {
    if (!docState || docState.status !== 'pending_download') return false

    const sentAt = typeof docState.sent_at === 'string' ? docState.sent_at : ''
    const promptedAt = typeof docState.prompted_at === 'string' ? docState.prompted_at : ''

    if (!sentAt) return !promptedAt
    if (!promptedAt) return true

    return promptedAt < sentAt
}

interface NotificationItem {
    id: string;
    msg: string;
    time: string;
    read: boolean;
}

export default function DashboardPage() {
  const halloween = useIsHalloween()
  const navidad = useIsNavidad()
  const supabase = createClient()
  const router = useRouter()
  
  // ESTADOS PRINCIPALES (Agregado 'uploads')
  const [activeTab, setActiveTab] = useState<'home' | 'ficha' | 'documents' | 'uploads' | 'lectura' | 'profile'>('home')

  // DATOS DEL USUARIO
  const [userName, setUserName] = useState('')
  const [cargando, setCargando] = useState(true)
  const [userEmail, setUserEmail] = useState('')
  const [userId, setUserId] = useState('')
  const [fichaId, setFichaId] = useState<string | null>(null)
  const [fullWorkerData, setFullWorkerData] = useState<any>(null)
  
  // ESTADOS DE DOCUMENTOS
  const [docStates, setDocStates] = useState<any>({})
  const [fichaStatus, setFichaStatus] = useState<string>('')
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null)
  const [showPhotoGate, setShowPhotoGate] = useState(false) 
  
  // MODALES
  const [docToFill, setDocToFill] = useState<{id: string, category: 'ssoma' | 'rrhh'} | null>(null) 
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [isNotifOpen, setIsNotifOpen] = useState(false)

  // --- COLA DE DESCARGAS OBLIGATORIAS ---
  const [downloadQueue, setDownloadQueue] = useState<{key: string, label: string, file: string}[]>([])

  // --- ESTADO DEL CHAT ---
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [hoja, setHoja] = useState<'cuenta' | 'ayuda' | 'instalar' | 'salir' | null>(null)
  const [filtroRegistros, setFiltroRegistros] = useState(0)
  const [renovar, setRenovar] = useState<Vencimiento | null>(null)
  const fotoRef = useRef<HTMLInputElement>(null)
  const archivoRef = useRef<HTMLInputElement>(null)
  const renovarPendiente = useRef<Vencimiento | null>(null)
  const [tourAbierto, setTourAbierto] = useState(false)

  // REFS PARA REALTIME
  const docStatesRef = useRef(docStates)
  const fichaStatusRef = useRef(fichaStatus)
  const downloadQueueRef = useRef(downloadQueue)
  const isInitialLoad = useRef(true)

  useEffect(() => { docStatesRef.current = docStates }, [docStates])
  useEffect(() => { fichaStatusRef.current = fichaStatus }, [fichaStatus])
  useEffect(() => { downloadQueueRef.current = downloadQueue }, [downloadQueue])

  const markMandatoryDownloadsPrompted = async (keys: string[]) => {
      if (!fichaId || keys.length === 0) return

      try {
          const { data: currentFicha } = await supabase.from('fichas').select('doc_states').eq('id', fichaId).single()
          const currentStates = currentFicha?.doc_states || {}
          const nextStates = { ...currentStates }
          const promptedAt = new Date().toISOString()
          let changed = false

          keys.forEach((key) => {
              const currentState = currentStates[key]
              if (shouldPromptMandatoryDownload(currentState)) {
                  nextStates[key] = {
                      ...currentState,
                      prompted_at: promptedAt,
                  }
                  changed = true
              }
          })

          if (!changed) return

          await supabase.from('fichas').update({ doc_states: nextStates }).eq('id', fichaId)
          setDocStates(nextStates)
          docStatesRef.current = nextStates
          setFullWorkerData((prev: any) => prev ? { ...prev, doc_states: nextStates } : prev)
      } catch (error) {
          console.error('No se pudo marcar la descarga obligatoria como mostrada', error)
      }
  }

  const playNotificationSound = () => {
      const audio = new Audio('/notification2.mp3')
      audio.play().catch(e => console.log("Audio bloqueado:", e))
  }

  // --- CARGA INICIAL ---
  useEffect(() => {
    const getUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/'); return }
      setUserId(user.id)
      setUserEmail(user.email || '')

      const { data: profile } = await supabase.from('profiles').select('nombres').eq('id', user.id).single()
      if (profile) {
          const n = (profile.nombres || '').trim().split(/\s+/)[0].toLowerCase()
          setUserName(n.charAt(0).toUpperCase() + n.slice(1))
      }

      await fetchFichaData(user.id)
      setCargando(false)
      isInitialLoad.current = false 
    }
    getUserData()

    // --- REALTIME LISTENER ---
    const channel = supabase.channel('worker-docs')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'fichas' }, (payload: any) => {
            if (payload.new.user_id === userId) {
                if (isInitialLoad.current) return 

                const newData = payload.new
                setFullWorkerData(newData)
                const newDocs = newData.doc_states || {}
                const oldDocs = docStatesRef.current
                
                // Analizar cambios en documentos
                Object.keys(newDocs).forEach(key => {
                    const oldStatus = oldDocs[key]?.status
                    const newStatus = newDocs[key]?.status
          const docName = DOC_LABELS_SSOMA_CLEAN[key] || DOC_LABELS_RRHH[key] || key

                    // Habilitación de firma
                    if (newStatus === 'unlocked' && oldStatus !== 'unlocked') {
                        addNotification(`Se ha habilitado el documento: ${docName}`)
                        toast.info(`📝 Habilitado: ${docName}`)
                        playNotificationSound()
                    }
                    
                    // Bloqueo
                    else if (newStatus === 'locked' && oldStatus === 'unlocked') {
                        addNotification(`El documento ha sido bloqueado: ${docName}`)
                        toast.warning(`🔒 Bloqueado: ${docName}`)
                    }
                    
                    // Los PDF de lectura ahora estan siempre disponibles.
                    // El sustento se registra solo cuando el trabajador descarga.
                })

                // Detectar si el Admin subió un archivo nuevo en 'uploads_state'
                const oldUploads = fullWorkerData?.uploads_state || {}
                const newUploads = newData.uploads_state || {}
                // Comparamos claves
                const newKeys = Object.keys(newUploads).filter(k => !oldUploads[k])
                if (newKeys.length > 0) {
                    addNotification("SSOMA ha subido nuevos documentos a tu carpeta.")
                    toast.success("📂 Nuevo archivo disponible en Archivos SSOMA")
                    playNotificationSound()
                }

                const newFichaState = newData.estado
                const oldFichaState = fichaStatusRef.current

                if (newFichaState === 'completado' && oldFichaState !== 'completado') {
                    addNotification("¡Tu ficha ha sido validada por la Administración!")
                    toast.success("✅ Ficha Validada Correctamente")
                    playNotificationSound()
                }

                setDocStates(newDocs)
                setFichaStatus(newFichaState)
            }
        }).subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [userId]) 

  const fetchFichaData = async (uid: string) => {
      const { data } = await supabase.from('fichas').select('*').eq('user_id', uid).single()
      if (data) {
          setFichaId(data.id)
          setFullWorkerData(data)
          setDocStates(data.doc_states || {})
          setFichaStatus(data.estado || '')

          // ── Gate de foto de perfil ──
          // Si no tiene foto, bloqueamos el dashboard hasta que suba una.
          const photoUrl = (data as any).foto_perfil_url || null
          setProfilePhotoUrl(photoUrl)
          if (!photoUrl) setShowPhotoGate(true)

          setDownloadQueue([])
      }
  }

  const addNotification = (msg: string) => {
      const newNotif: NotificationItem = {
          id: Date.now().toString(),
          msg,
          time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
          read: false
      }
      setNotifications(prev => [newNotif, ...prev])
  }

  const handleMandatoryDownload = async (currentItem: { key: string, label: string, file: string }) => {
      if (!currentItem) return

      const link = document.createElement('a');
      link.href = `/${currentItem.file}`; 
      link.download = currentItem.file;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      try {
          const { data: currentFicha } = await supabase.from('fichas').select('doc_states').eq('id', fichaId).single()
          const currentStates = currentFicha?.doc_states || {}
          
          const newStates = { 
              ...currentStates, 
              [currentItem.key]: { 
                  ...(currentStates[currentItem.key] || {}),
                  status: 'downloaded', 
                  downloaded_at: new Date().toISOString(),
                  label: currentItem.label,
                  file: currentItem.file
              } 
          }
          
          await supabase.from('fichas').update({ doc_states: newStates }).eq('id', fichaId)

          docStatesRef.current = newStates
          setFullWorkerData((prev: any) => prev ? { ...prev, doc_states: newStates } : prev)
          setDocStates(newStates)
          toast.success(`Descarga registrada: ${currentItem.label}`)
      } catch (e) {
          console.error("Error al confirmar descarga", e)
          toast.error("Error de conexión. Intenta de nuevo.")
      }
  }

  const handleLogout = async () => { await supabase.auth.signOut(); router.push('/') }
  const unreadCount = notifications.filter(n => !n.read).length

  // --- CÁLCULOS DEL DASHBOARD ---
  const allDocKeys = [...Object.keys(DOC_LABELS_SSOMA_CLEAN), ...Object.keys(DOC_LABELS_RRHH)]
  const totalDocs = allDocKeys.length
  const completedDocs = allDocKeys.filter(key => docStates[key]?.status === 'completed').length
  const unlockedSignDocs = allDocKeys.filter(key => docStates[key]?.status === 'unlocked').length
  const pendingMandatoryDownloads = Object.keys(MANDATORY_DOWNLOADS).filter(
      (k) => docStates[k]?.status !== 'downloaded'
  ).length
  const totalPendingAction = unlockedSignDocs
  const progress = totalDocs > 0 ? Math.round((completedDocs / totalDocs) * 100) : 0

  const titulos: Record<typeof activeTab, string> = {
    home: `Hola${userName ? `, ${userName}` : ''}`,
    ficha: fichaStatus === 'completado' ? 'Mi ficha' : 'Actualizar ficha',
    documents: 'Mis registros',
    uploads: 'Archivos SSOMA',
    lectura: 'Lectura obligatoria',
    profile: 'Perfil',
  }
  const fechaHoy = (() => {
    const t = new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '')
    return t.charAt(0).toUpperCase() + t.slice(1)
  })()
  const vencimientos = vencimientosDe(fullWorkerData)

  // Renovar un documento vencido sin abrir la ficha (igual que RenovarDocumento.kt de la app).
  const renovarConArchivo = async (v: Vencimiento, file: File) => {
      const id = toast.loading('Subiendo y leyendo la fecha…')
      try {
          const ext = (file.name.split('.').pop() || (file.type.includes('pdf') ? 'pdf' : 'jpg')).toLowerCase()
          const nombre = `${crypto.randomUUID()}.${ext}`
          const { error: upErr } = await supabase.storage.from('documentos').upload(nombre, file, { contentType: file.type, upsert: true })
          if (upErr) throw upErr
          const url = supabase.storage.from('documentos').getPublicUrl(nombre).data.publicUrl
          // Primero archivo nuevo y fecha vacía: si la IA falla, el admin ve "falta fecha" en vez de una fecha vencida.
          let cambios: Record<string, any> = { [v.urlField]: url, [v.dateField]: null }
          const { error: e1 } = await supabase.from('fichas').update(cambios).eq('user_id', userId)
          if (e1) throw e1
          const fechas = await extractDocDates(url, v.docType)
          const fecha = fechas?.fecha_caducidad ?? null
          if (fecha) {
              const conFecha: Record<string, any> = { [v.dateField]: fecha }
              // Al renovar antecedentes puede llegar otro documento (CUL ↔ certificado): guardamos cuál es.
              if (v.docType === 'antecedentes' && fechas?.tipo) conFecha.antecedentes_tipo = fechas.tipo
              const { error: e2 } = await supabase.from('fichas').update(conFecha).eq('user_id', userId)
              if (!e2) cambios = { ...cambios, ...conFecha }
          }
          setFullWorkerData((prev: any) => prev ? { ...prev, ...cambios } : prev)
          toast.success(fecha ? `Listo. ${v.title} vence el ${formatDate(fecha)}.` : 'Documento enviado. Administración revisará la fecha.', { id })
      } catch (err) {
          console.error('No se pudo renovar el documento', err)
          toast.error('No se pudo subir. Revisa tu conexión e intenta de nuevo.', { id })
      }
  }
  const abrirGuia = () => { setActiveTab('home'); setIsNotifOpen(false); setTourAbierto(true) }
  // La guía sale sola la primera vez, cuando ya cargó todo y no falta la foto.
  useEffect(() => {
      if (cargando || showPhotoGate) return
      let vista = '1'
      try { vista = localStorage.getItem(TOUR_VISTO) || '' } catch { /* sin almacenamiento */ }
      if (vista) return
      const t = setTimeout(abrirGuia, 700)
      return () => clearTimeout(t)
  }, [cargando, showPhotoGate])

  const elegirArchivo = (capturar: boolean) => {
      renovarPendiente.current = renovar
      setRenovar(null)
      ;(capturar ? fotoRef.current : archivoRef.current)?.click()
  }
  const alElegir = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      const v = renovarPendiente.current
      e.target.value = ''
      renovarPendiente.current = null
      if (file && v) renovarConArchivo(v, file)
  }

  return (
    <div className="ios-ui flex flex-col h-dvh bg-bone overflow-hidden relative">
      <main className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        <div className={`mx-auto max-w-[640px] px-4 pt-[env(safe-area-inset-top)] ${activeTab === 'ficha' ? 'pb-[calc(24px+env(safe-area-inset-bottom))]' : navidad && activeTab === 'home' && !cargando ? 'pb-[calc(49px+env(safe-area-inset-bottom))]' : 'pb-[calc(49px+env(safe-area-inset-bottom)+104px)]'}`}>

            {/* Barra superior: foto (en Inicio) y campana; en la ficha, "‹ Inicio". */}
            {activeTab === 'ficha' ? (
                <div className="h-11 flex items-center -ml-2">
                    <button type="button" onClick={() => setActiveTab('home')} className="min-h-[44px] flex items-center gap-0.5 pr-3 text-[17px] text-ink">
                        <ChevronLeft size={26} strokeWidth={2.2} aria-hidden /> Inicio
                    </button>
                </div>
            ) : (
                <CabeceraNavidad activa={navidad} casa={activeTab === 'home'}>
                <div className="h-11 flex items-center justify-between">
                    {activeTab === 'home' ? (
                        <span className={`w-[34px] h-[34px] rounded-full overflow-hidden bg-graphite text-white text-[14px] font-semibold flex items-center justify-center ${navidad ? 'ring-[1.5px] ring-white' : ''}`}>
                            {profilePhotoUrl
                                ? <img src={profilePhotoUrl} alt="" className="w-full h-full object-cover" />
                                : (halloween ? <PumpkinIcon size={24} /> : (userName || 'R').charAt(0).toUpperCase())}
                        </span>
                    ) : <span />}
                    <div className="relative -mr-2">
                        <button
                            type="button"
                            aria-label={unreadCount > 0 ? `Notificaciones, ${unreadCount} nuevas` : 'Notificaciones'}
                            onClick={() => { setIsNotifOpen(!isNotifOpen); setNotifications(prev => prev.map(n => ({ ...n, read: true }))) }}
                            className={`relative w-11 h-11 flex items-center justify-center ${navidad ? 'text-white' : 'text-ink'}`}
                        >
                            <Bell size={22} strokeWidth={1.9} />
                            {unreadCount > 0 && <span className={`absolute top-2 right-2.5 w-2.5 h-2.5 rounded-full border-2 ${navidad ? 'bg-white border-navidad' : 'bg-coral border-bone'}`} />}
                        </button>
                        <AnimatePresence>
                            {isNotifOpen && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}
                                    transition={{ duration: 0.18, ease: EASE_IOS }}
                                    className="absolute right-0 top-12 w-[300px] max-w-[calc(100vw-32px)] origin-top-right rounded-xl bg-paper border border-mist shadow-[0_12px_32px_rgba(17,20,24,0.16)] overflow-hidden z-50"
                                >
                                    <div className="h-11 px-4 flex items-center justify-between border-b border-mist">
                                        <span className="text-[15px] font-semibold text-ink">Notificaciones</span>
                                        {notifications.length > 0 && <button type="button" onClick={() => setNotifications([])} className="min-h-[44px] text-[15px] text-ink">Borrar</button>}
                                    </div>
                                    <div className="max-h-72 overflow-y-auto">
                                        {notifications.length === 0
                                            ? <p className="px-4 py-6 text-center text-[15px] text-muted">Sin novedades</p>
                                            : notifications.map(n => (
                                                <div key={n.id} className="px-4 py-3 border-b border-mist-soft last:border-0">
                                                    <p className="text-[15px] leading-5 text-ink">{n.msg}</p>
                                                    <p className="text-[13px] text-muted mt-0.5">{n.time}</p>
                                                </div>
                                            ))}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
                <LargeTitle subtitle={activeTab === 'home' ? fechaHoy : undefined} claro={navidad} className={navidad && activeTab === 'home' ? 'pr-[130px]' : ''}>{titulos[activeTab]}</LargeTitle>
                </CabeceraNavidad>
            )}

                {/* VISTA: INICIO — igual que la app: Para hoy, legajo y accesos */}
                {activeTab === 'home' && cargando && (
                    <div aria-busy="true" aria-label="Cargando" className="mt-[38px] space-y-5">
                        <div className="h-[72px] rounded-xl bg-paper" />
                        <div className="h-[108px] rounded-xl bg-paper" />
                        <div className="h-[216px] rounded-xl bg-paper" />
                    </div>
                )}
                {activeTab === 'home' && !cargando && (
                    <div id="wt-home-content">
                        <div id="wt-today">
                            <SectionLabel>{(() => {
                                const n = vencimientos.length + (unlockedSignDocs > 0 ? 1 : 0) + (pendingMandatoryDownloads > 0 ? 1 : 0)
                                return n === 0 ? 'Para hoy' : `Para hoy · ${n}`
                            })()}</SectionLabel>
                            <div className="relative">
                            <Group>
                                {vencimientos.map((v) => (
                                    <Row
                                        key={v.title}
                                        icon={<FileWarning size={17} />}
                                        tone={v.vencido ? 'coral' : 'amber'}
                                        title={v.title}
                                        subtitle={v.label}
                                        subtitleClass={v.vencido ? 'text-coral' : 'text-amber-ink'}
                                        onClick={() => setRenovar(v)}
                                        chevron={false}
                                        trailing={<span className="h-8 px-3.5 rounded-full bg-ink text-white text-[15px] font-semibold flex items-center">Renovar</span>}
                                    />
                                ))}
                                {unlockedSignDocs > 0 && (
                                    <Row
                                        icon={<PenLine size={17} />}
                                        tone="amber"
                                        title={unlockedSignDocs === 1 ? 'Firmar 1 documento' : `Firmar ${unlockedSignDocs} documentos`}
                                        subtitle="SSOMA y RRHH"
                                        onClick={() => setActiveTab('documents')}
                                    />
                                )}
                                {pendingMandatoryDownloads > 0 && (
                                    <Row
                                        icon={<BookOpen size={17} />}
                                        title={pendingMandatoryDownloads === 1 ? 'Leer 1 documento obligatorio' : `Leer ${pendingMandatoryDownloads} documentos obligatorios`}
                                        subtitle="Cada descarga queda registrada"
                                        onClick={() => setActiveTab('lectura')}
                                    />
                                )}
                                {vencimientos.length === 0 && unlockedSignDocs === 0 && pendingMandatoryDownloads === 0 && (
                                    <Row
                                        icon={<Check size={17} strokeWidth={2.6} />}
                                        tone="mint"
                                        title="Estás al día"
                                        subtitle="No tienes documentos por firmar, leer ni renovar."
                                    />
                                )}
                            </Group>
                            {navidad && <Adorno src="acebo" style={{ right: -10, top: -26, width: 42 }} />}
                            </div>
                        </div>

                        <div className="relative overflow-hidden mt-5 rounded-xl bg-paper px-4 py-3.5">
                            {navidad && <>
                                <Adorno src="copo" style={{ right: 60, top: 16, width: 12, opacity: 0.5 }} />
                                <Adorno src="regalos_pila" style={{ right: 14, bottom: -8, width: 34 }} />
                            </>}
                            <div className="relative flex justify-between text-[13px] font-medium text-muted"><span>Tu legajo</span><span className="tnum">{progress}%</span></div>
                            <p className="relative mt-1 text-[20px] leading-[25px] font-semibold text-ink tnum">{completedDocs} de {totalDocs} documentos firmados</p>
                            <ProgressBar value={progress} className={`relative mt-2.5 ${navidad ? 'mr-10' : ''}`} />
                        </div>

                        <SectionLabel>Accesos rápidos</SectionLabel>
                        <div className="relative">
                        <Group>
                            <Row
                                id="wt-ficha"
                                icon={<FileText size={17} />}
                                tone={navidad ? 'navidad' : undefined}
                                title={fichaStatus === 'completado' ? 'Mi ficha' : 'Actualizar ficha'}
                                subtitle={fichaStatus === 'completado' ? 'Enviada · tus datos y documentos' : 'Datos personales · 5 pasos'}
                                onClick={() => setActiveTab('ficha')}
                            />
                            <Row
                                icon={<ClipboardCheck size={17} />}
                                tone={navidad ? 'navidad' : undefined}
                                title="Mis registros"
                                subtitle={totalPendingAction === 0 ? 'Sin documentos por firmar' : totalPendingAction === 1 ? '1 documento por firmar' : `${totalPendingAction} documentos por firmar`}
                                onClick={() => setActiveTab('documents')}
                            />
                            <Row
                                icon={<Folder size={17} />}
                                tone={navidad ? 'navidad' : undefined}
                                title="Archivos SSOMA"
                                subtitle="PDFs y anexos de tu legajo"
                                onClick={() => setActiveTab('uploads')}
                            />
                        </Group>
                        {navidad && <Adorno src="luces" style={{ right: 8, top: -14, width: 124 }} />}
                        </div>
                        {navidad && <EscenaNavidad />}
                    </div>
                )}

                {/* VISTA: FICHA — se abre desde "Actualizar Ficha", como en la app */}
                {activeTab === 'ficha' && (
                    <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28, ease: EASE_IOS }}>
                        <FichaForm />
                    </motion.div>
                )}

                {/* VISTA: REGISTROS — por firmar y firmados, como la app */}
                {activeTab === 'documents' && (() => {
                    const grupos = [
                        { titulo: 'SSOMA', categoria: 'ssoma' as const, docs: Object.entries(DOC_LABELS_SSOMA_CLEAN) as [string, string][] },
                        { titulo: 'RRHH', categoria: 'rrhh' as const, docs: Object.entries(DOC_LABELS_RRHH) as [string, string][] },
                    ]
                    const firmado = (id: string) => docStates[id]?.status === 'completed'
                    const firmados = grupos.reduce((n, g) => n + g.docs.filter(([id]) => firmado(id)).length, 0)
                    const pendientes = grupos.reduce((n, g) => n + g.docs.length, 0) - firmados
                    const visibles = grupos
                        .map((g) => ({ ...g, docs: g.docs.filter(([id]) => firmado(id) === (filtroRegistros === 1)) }))
                        .filter((g) => g.docs.length > 0)
                    return (
                        <div className="mt-2">
                            <Segmented label="Filtrar registros" options={[`Por firmar · ${pendientes}`, `Firmados · ${firmados}`]} value={filtroRegistros} onChange={setFiltroRegistros} />
                            {visibles.length === 0 ? (
                                <div className="mt-5">
                                    {filtroRegistros === 0
                                        ? <EmptyState icon={<Check size={22} strokeWidth={2.6} />} tone="mint" title="Estás al día" body="No tienes documentos por firmar. Te avisaremos cuando RRHH o SSOMA te asignen uno." />
                                        : <EmptyState icon={<FileText size={22} />} title="Aún no firmas documentos" body="Cuando firmes un documento aparecerá aquí." />}
                                </div>
                            ) : visibles.map((g) => (
                                <div key={g.titulo}>
                                    <SectionLabel>{g.titulo}</SectionLabel>
                                    <Group>
                                        {g.docs.map(([id, label]) => {
                                            const st = docStates[id]?.status
                                            const abierto = st === 'completed' || st === 'unlocked'
                                            return (
                                                <Row
                                                    key={id}
                                                    icon={st === 'completed' ? <Check size={17} strokeWidth={2.6} /> : st === 'unlocked' ? <PenLine size={17} /> : <Lock size={16} />}
                                                    tone={st === 'completed' ? 'mint' : st === 'unlocked' ? 'amber' : 'neutral'}
                                                    title={<span className={`line-clamp-3 ${abierto ? '' : 'text-muted'}`}>{label}</span>}
                                                    subtitle={st === 'completed' ? 'Firmado' : st === 'unlocked' ? 'Firma requerida' : 'Bloqueado · lo habilita el administrador'}
                                                    subtitleClass={st === 'unlocked' ? 'text-amber-ink' : 'text-muted'}
                                                    onClick={abierto ? () => setDocToFill({ id, category: g.categoria }) : undefined}
                                                />
                                            )
                                        })}
                                    </Group>
                                </div>
                            ))}
                        </div>
                    )
                })()}

                {/* VISTA: ARCHIVOS SSOMA — lo que sube la administración */}
                {activeTab === 'uploads' && (() => {
                    const disponibles = SSOMA_UPLOADS_CONFIG.filter((d) => !!fullWorkerData?.uploads_state?.[d.id]).length
                    return (
                        <div>
                            <p className="mt-1 text-[15px] leading-5 text-muted">Documentos de tu legajo que sube la administración. Tócalos para abrirlos.</p>
                            <SectionLabel>{disponibles === 0 ? 'Ninguno disponible todavía' : disponibles === 1 ? '1 disponible' : `${disponibles} disponibles`}</SectionLabel>
                            <Group>
                                {SSOMA_UPLOADS_CONFIG.map((doc) => {
                                    const f = fullWorkerData?.uploads_state?.[doc.id]
                                    const fecha = f?.uploaded_at ? new Date(f.uploaded_at).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' }) : null
                                    return (
                                        <Row
                                            key={doc.id}
                                            icon={<FileText size={17} />}
                                            title={<span className={`line-clamp-2 ${f ? '' : 'text-muted'}`}>{doc.label}</span>}
                                            subtitle={!f ? 'Aún no disponible' : fecha ? `Subido el ${fecha}` : 'Disponible'}
                                            onClick={f ? () => window.open(f.url, '_blank', 'noopener') : undefined}
                                            chevron={false}
                                            trailing={f ? <ExternalLink size={18} className="text-muted shrink-0" aria-hidden /> : undefined}
                                        />
                                    )
                                })}
                            </Group>
                        </div>
                    )
                })()}

                {/* VISTA: LECTURA OBLIGATORIA — cada descarga queda registrada */}
                {activeTab === 'lectura' && (() => {
                    const items = Object.entries(MANDATORY_DOWNLOADS)
                    const hechos = items.filter(([k]) => docStates[k]?.status === 'downloaded').length
                    const dosCifras = (n: number) => String(n).padStart(2, '0')
                    return (
                        <div>
                            <p className="mt-1 text-[15px] leading-5 text-muted">Estos documentos debes leerlos. Cada descarga queda registrada como evidencia para el administrador.</p>
                            <div className="mt-4 rounded-xl bg-paper px-4 py-3.5">
                                <p className="text-[17px] leading-[22px] font-semibold text-ink tnum">
                                    {hechos === items.length ? `Leíste todo: ${hechos} de ${items.length} descargados` : `${hechos} de ${items.length} descargados`}
                                </p>
                                <ProgressBar value={items.length ? (hechos / items.length) * 100 : 0} className="mt-2.5" />
                            </div>
                            <Group className="mt-5">
                                {items.map(([key, cfg]) => {
                                    const st = docStates[key] || {}
                                    const listo = st.status === 'downloaded'
                                    const d = st.downloaded_at ? new Date(st.downloaded_at) : null
                                    const cuando = d ? `${dosCifras(d.getDate())}/${dosCifras(d.getMonth() + 1)} a las ${dosCifras(d.getHours())}:${dosCifras(d.getMinutes())}` : null
                                    const bajar = () => handleMandatoryDownload({ key, label: cfg.label, file: cfg.file })
                                    return (
                                        <Row
                                            key={key}
                                            icon={listo ? <Check size={17} strokeWidth={2.6} /> : <FileText size={17} />}
                                            tone={listo ? 'mint' : 'neutral'}
                                            title={<span className="line-clamp-2">{cfg.label}</span>}
                                            subtitle={listo ? `Descargado${cuando ? ` el ${cuando}` : ''}` : 'Pendiente de descarga'}
                                            subtitleClass={listo ? 'text-mint-deep' : 'text-amber-ink'}
                                            trailing={listo
                                                ? <button type="button" onClick={bajar} aria-label={`Descargar de nuevo ${cfg.label}`} className="ios-press w-11 h-11 -mr-2 shrink-0 rounded-full flex items-center justify-center text-muted"><Download size={20} /></button>
                                                : <button type="button" onClick={bajar} className="ios-press h-11 shrink-0 flex items-center"><span className="h-8 px-3.5 rounded-full bg-ink text-white text-[15px] font-semibold flex items-center">Descargar</span></button>}
                                        />
                                    )
                                })}
                            </Group>
                        </div>
                    )
                })()}

                {/* VISTA: PERFIL — cuenta, ayuda, soporte e instalación */}
                {activeTab === 'profile' && (() => {
                    const nombre = [fullWorkerData?.nombres?.trim().split(/\s+/)[0], fullWorkerData?.apellido_paterno]
                        .filter(Boolean).join(' ').toLowerCase().replace(/(^|\s)\S/g, (c: string) => c.toUpperCase()) || userName || 'Usuario'
                    const iniciales = nombre.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()
                    const correoReal = userEmail && !userEmail.endsWith('@ruag.sistema') ? userEmail : null
                    // Perfil nunca se dibuja en el servidor (arranca en Inicio), así que leer navigator aquí es seguro.
                    const verInstalar = esIos() && !estaInstalada()
                    return (
                        <div>
                            <div className="mt-2 rounded-xl bg-paper p-4 flex items-center gap-3.5">
                                <span className="w-[60px] h-[60px] shrink-0 rounded-full overflow-hidden bg-graphite text-white text-[22px] font-semibold flex items-center justify-center">
                                    {profilePhotoUrl ? <img src={profilePhotoUrl} alt="" className="w-full h-full object-cover" /> : iniciales}
                                </span>
                                <div className="flex-1 min-w-0">
                                    <p className="text-[20px] leading-[25px] font-semibold text-ink truncate">{nombre}</p>
                                    <p className={`text-[15px] leading-5 truncate ${correoReal ? 'text-muted' : 'text-amber-ink'}`}>{correoReal || 'Agrega tu correo en Tu cuenta'}</p>
                                </div>
                            </div>
                            <button id="wt-photo-btn" type="button" onClick={() => setShowPhotoGate(true)} className="ml-2 mt-1 min-h-[44px] px-2 text-[15px] font-medium text-ink">
                                {profilePhotoUrl ? 'Cambiar foto' : 'Subir foto'}
                            </button>
                            <SectionLabel className="mt-3.5">Cuenta</SectionLabel>
                            <Group>
                                <Row icon={<UserCog size={17} />} title="Tu cuenta" subtitle="Correo y contraseña" onClick={() => setHoja('cuenta')} />
                                <Row icon={<HelpCircle size={17} />} title="Ayuda" subtitle="Preguntas frecuentes y chat" onClick={() => setHoja('ayuda')} />
                                <Row icon={<Compass size={17} />} title="Guía de uso" subtitle="7 pasos cortos" onClick={abrirGuia} />
                                <Row icon={<LifeBuoy size={17} />} title="Soporte técnico" subtitle="Reportar una falla o pedir una mejora" onClick={() => window.open(SUPPORT_PWA_URL, '_blank', 'noopener')} />
                                {verInstalar && <Row icon={<SquarePlus size={17} />} title="Instalar en el iPhone" subtitle="Abre como app desde tu inicio" onClick={() => setHoja('instalar')} />}
                            </Group>
                            <Group className="mt-6">
                                <button type="button" onClick={() => setHoja('salir')} className="w-full min-h-[52px] text-[17px] text-coral active:bg-linen/70">Cerrar sesión</button>
                            </Group>
                            <p className="mt-5 text-center text-[13px] leading-[18px] text-muted">RUAG Digital · versión {VERSION_PORTAL}</p>
                        </div>
                    )
                })()}

        </div>
      </main>

      {activeTab !== 'ficha' && (
        <TabBar
          active={activeTab as 'home' | 'documents' | 'uploads' | 'lectura' | 'profile'}
          onSelect={(k) => { setActiveTab(k); setIsNotifOpen(false) }}
          items={[
            { key: 'home', label: 'Inicio', id: 'wt-nav-home', icon: <Home size={25} strokeWidth={activeTab === 'home' ? 2.2 : 1.7} /> },
            { key: 'documents', label: 'Registros', id: 'wt-documents', badge: cargando ? 0 : totalPendingAction, icon: <ClipboardCheck size={25} strokeWidth={activeTab === 'documents' ? 2.2 : 1.7} /> },
            { key: 'uploads', label: 'SSOMA', id: 'wt-uploads', icon: <Folder size={25} strokeWidth={activeTab === 'uploads' ? 2.2 : 1.7} /> },
            { key: 'lectura', label: 'Lectura', id: 'wt-lectura', badge: cargando ? 0 : pendingMandatoryDownloads, icon: <BookOpen size={25} strokeWidth={activeTab === 'lectura' ? 2.2 : 1.7} /> },
            { key: 'profile', label: 'Perfil', id: 'wt-profile', icon: <User size={25} strokeWidth={activeTab === 'profile' ? 2.2 : 1.7} /> },
          ]}
        />
      )}

      {/* --- MODAL LLENADO DOCUMENTOS (VISUALIZACIÓN DE CARGOS Y CHECKLISTS) --- */}
      <AnimatePresence>
        {docToFill && (
            <DocumentFillingModal 
                docId={docToFill.id}
                category={docToFill.category}
                fichaId={fichaId}
                existingData={docStates[docToFill.id]?.data || {}}
                status={docStates[docToFill.id]?.status || 'locked'}
                fullFichaData={fullWorkerData}
                onClose={() => setDocToFill(null)}
                onSave={() => { fetchFichaData(userId); setDocToFill(null) }}
            />
        )}
      </AnimatePresence>

      {/* MODAL DE DESCARGA OBLIGATORIA — removido. Ahora los PDF de lectura
          están siempre disponibles en la pestaña "Lectura Obligatoria"
          del sidebar. La descarga registra evidencia en doc_states. */}

      {/* --- CHAT FLOTANTE --- */}
      {userId && (
          <ChatSystem
              workerId={userId}
              workerName={userName}
              currentUserId={userId}
              isAdmin={false}
              isOpen={isChatOpen}
              onOpen={() => setIsChatOpen(true)}
              onClose={() => setIsChatOpen(false)}
              fabBottom={activeTab === 'ficha' ? 'calc(88px + env(safe-area-inset-bottom))' : 'calc(65px + env(safe-area-inset-bottom))'}
          />
      )}

      {/* --- GATE FOTO DE PERFIL (bloquea sólo si no hay foto previa) --- */}
      <AnimatePresence>
        {showPhotoGate && userId && (
            <ProfilePhotoGate
                userId={userId}
                workerName={userName}
                dismissible={!!profilePhotoUrl}
                currentUrl={profilePhotoUrl}
                onDismiss={() => setShowPhotoGate(false)}
                onUploaded={(url) => {
                    setProfilePhotoUrl(url)
                    setFullWorkerData((prev: any) => prev ? { ...prev, foto_perfil_url: url } : prev)
                    setShowPhotoGate(false)
                }}
            />
        )}
      </AnimatePresence>

      {/* --- RENOVAR DOCUMENTO VENCIDO --- */}
      <input ref={fotoRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={alElegir} />
      <input ref={archivoRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={alElegir} />
      <ActionSheet
        open={!!renovar}
        onClose={() => setRenovar(null)}
        title={renovar ? `Renovar ${renovar.title}` : undefined}
        message="Sube el vigente; leemos la nueva fecha solos."
        actions={[
          { label: 'Tomar foto del documento', onClick: () => elegirArchivo(true) },
          { label: 'Elegir archivo', onClick: () => elegirArchivo(false) },
        ]}
      />

      <WorkerTour open={tourAbierto} onClose={() => setTourAbierto(false)} />

      {/* --- HOJAS DE PERFIL --- */}
      <CuentaSheet open={hoja === 'cuenta'} onClose={() => setHoja(null)} userEmail={userEmail} supabase={supabase} onEmailUpdated={setUserEmail} />
      <AyudaSheet open={hoja === 'ayuda'} onClose={() => setHoja(null)} onOpenChat={() => { setHoja(null); setIsChatOpen(true) }} />
      <IosInstallSheet open={hoja === 'instalar'} onClose={() => setHoja(null)} />
      <ActionSheet
        open={hoja === 'salir'}
        onClose={() => setHoja(null)}
        title="¿Cerrar sesión?"
        message="Tendrás que entrar de nuevo con tu DNI o correo."
        actions={[{ label: 'Cerrar sesión', destructive: true, onClick: handleLogout }]}
      />

    </div>
  )
}

// --- COMPONENTES AUXILIARES ---

/** Documentos vencidos o por vencer, para "Para hoy" (igual que vencimientosDe en Android). */
type Vencimiento = { title: string; label: string; vencido: boolean; urlField: string; dateField: string; docType: 'dni' | 'retcc' | 'antecedentes' }

/** Documentos vencidos o por vencer, con la columna del archivo y de la fecha que se reemplazan al renovar. */
function vencimientosDe(worker: any): Vencimiento[] {
    if (!worker) return []
    const docs = [
        { title: 'DNI', urlField: 'url_dni_frontal', dateField: 'dni_fecha_vencimiento', docType: 'dni' as const },
        { title: 'Carnet RETCC', urlField: 'url_carnet', dateField: 'fecha_vencimiento_retcc', docType: 'retcc' as const },
        { title: antecedentesNombre(worker.antecedentes_tipo), urlField: 'url_antecedentes', dateField: 'antecedentes_fecha_vencimiento', docType: 'antecedentes' as const },
    ]
    return docs
        .filter((d) => worker[d.urlField])
        .map((d) => ({ ...d, info: getExpiryInfo(worker[d.dateField], d.docType) }))
        .filter((d) => d.info.level === 'vencido' || d.info.level === 'por_vencer')
        .map(({ info, ...d }) => ({ ...d, label: info.label, vencido: info.level === 'vencido' }))
}

const VERSION_PORTAL = '11.0.0'

/** Hoja "Tu cuenta": correo y contraseña, como en la app. */
function CuentaSheet({ open, onClose, userEmail, supabase, onEmailUpdated }: {
    open: boolean; onClose: () => void; userEmail: string; supabase: any; onEmailUpdated: (email: string) => void
}) {
    const correoVisible = (userEmail || '').endsWith('@ruag.sistema') ? '' : userEmail
    const [email, setEmail] = useState(correoVisible)
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (open) { setEmail(correoVisible); setPassword(''); setConfirmPassword('') }
    }, [open, correoVisible])

    const handleUpdate = async () => {
        const currentEmail = (userEmail || '').toLowerCase()
        const cleanEmail = (email || '').trim().toLowerCase()
        const emailChanged = !!cleanEmail && cleanEmail !== currentEmail
        if (emailChanged && !/^\S+@\S+\.\S+$/.test(cleanEmail)) { toast.error('Revisa el correo: no tiene un formato válido.'); return }
        if (password && password !== confirmPassword) { toast.error('Las contraseñas no coinciden.'); return }
        if (password && password.length < 6) { toast.error('La contraseña debe tener al menos 6 caracteres.'); return }
        if (!emailChanged && !password) { toast.info('No hay cambios para guardar.'); return }

        setLoading(true)
        // Correo del sistema (falso, generado por el importador T-REGISTRO):
        // se cambia SIN verificación vía API admin.
        const isSystemEmail = currentEmail.endsWith('@ruag.sistema')

        try {
            if (emailChanged && isSystemEmail) {
                const { data: sess } = await supabase.auth.getSession()
                const token = sess?.session?.access_token
                const res = await fetch('/api/change-email', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify({ newEmail: cleanEmail, password: password || undefined }),
                })
                const json = await res.json()
                if (!res.ok) throw new Error(json?.error || 'No se pudo actualizar el correo')
                // Sincroniza la sesión local con el nuevo correo confirmado.
                await supabase.auth.refreshSession()
            } else {
                const updates: any = {}
                if (emailChanged) updates.email = cleanEmail
                if (password) updates.password = password
                const { error } = await supabase.auth.updateUser(updates)
                if (error) throw error
                // Con "Confirmar correo" desactivado el cambio es inmediato:
                // reflejamos el correo real en la ficha.
                if (emailChanged) {
                    const { data: u } = await supabase.auth.getUser()
                    if (u?.user?.id) await supabase.from('fichas').update({ correo: cleanEmail }).eq('user_id', u.user.id)
                }
            }
            if (emailChanged) onEmailUpdated(cleanEmail)
            toast.success('Cuenta actualizada', { description: emailChanged ? 'Desde ahora entra con tu nuevo correo.' : undefined })
            onClose()
        } catch (err: any) {
            toast.error('No se pudo actualizar', { description: err?.message || String(err) })
        } finally {
            setLoading(false)
        }
    }

    return (
        <Sheet open={open} onClose={onClose} title="Tu cuenta" cancelLabel="Cancelar" action={{ label: 'Guardar', onClick: handleUpdate, loading }} fullHeight>
            <SectionLabel className="mt-[18px]">Datos de acceso</SectionLabel>
            <Group>
                <Field label="Correo" labelWidth={110} type="email" autoComplete="email" autoCapitalize="none" placeholder="tu@correo.com"
                    value={email} onChange={(e) => setEmail(e.target.value)} />
                <Field label="Nueva clave" labelWidth={110} type="password" autoComplete="new-password" placeholder="Opcional"
                    value={password} onChange={(e) => setPassword(e.target.value)} />
                <Field label="Repetir" labelWidth={110} type="password" autoComplete="new-password" placeholder="Opcional"
                    value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </Group>
            <p className="mt-2 mx-4 text-[13px] leading-[18px] text-muted">Deja la clave vacía si no quieres cambiarla. Mínimo 6 caracteres.</p>
        </Sheet>
    )
}

const FAQS: [string, string][] = [
    ['¿Cómo actualizo mi ficha?', 'En Inicio toca “Actualizar ficha” y avanza por los pasos. Al final firmas y la envías. Si ya la enviaste, avísale a administración por el chat.'],
    ['¿Qué documentos son obligatorios?', 'DNI por ambos lados, certificado de antecedentes o CUL, y carnet RETCC. El personal de oficina no tiene obligatorios.'],
    ['¿Cómo renuevo un documento vencido?', 'En Inicio, en “Para hoy”, toca Renovar. Toma una foto o elige el archivo; la nueva fecha se lee sola.'],
    ['¿Dónde veo lo que ya firmé?', 'En la pestaña Registros, en “Firmados”.'],
    ['¿Cómo la pongo en mi inicio?', 'En Safari toca Compartir y luego “Agregar a inicio”. Se abre como una app, sin la barra de Safari.'],
    ['Olvidé mi clave o me bloquearon', 'Escríbele a administración por el chat. Si aún puedes entrar, cámbiala en Perfil › Tu cuenta.'],
    ['¿Se guarda mi ficha si cierro la app?', 'Sí. Tu avance se guarda en este equipo y sigues donde te quedaste.'],
]

/** Hoja "Ayuda": preguntas frecuentes y acceso al chat. */
function AyudaSheet({ open, onClose, onOpenChat }: { open: boolean; onClose: () => void; onOpenChat: () => void }) {
    const [abierta, setAbierta] = useState(-1)
    return (
        <Sheet open={open} onClose={onClose} title="Ayuda" cancelLabel="Cerrar" fullHeight>
            <p className="mt-2 mx-4 text-[15px] leading-5 text-muted">Respuestas rápidas a lo más preguntado.</p>
            <Group className="mt-4">
                {FAQS.map(([q, a], i) => (
                    <div key={q} className="ios-row pl-4">
                        <div className="ios-row-body pr-4">
                            <button type="button" aria-expanded={abierta === i} onClick={() => setAbierta(abierta === i ? -1 : i)}
                                className="w-full min-h-[52px] py-3 flex items-center gap-3 text-left">
                                <span className="flex-1 text-[17px] leading-[22px] text-ink">{q}</span>
                                <ChevronDown size={18} strokeWidth={2.4} aria-hidden
                                    className={`text-ash shrink-0 transition-transform duration-200 ${abierta === i ? 'rotate-180' : ''}`} />
                            </button>
                            <AnimatePresence initial={false}>
                                {abierta === i && (
                                    <motion.div className="overflow-hidden"
                                        initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.22, ease: EASE_IOS }}>
                                        <p className="pb-3 text-[15px] leading-5 text-muted">{a}</p>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                ))}
            </Group>
            <div className="mt-5 rounded-xl bg-paper p-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                    <p className="text-[15px] leading-5 font-semibold text-ink">¿No encontraste tu respuesta?</p>
                    <p className="text-[13px] leading-[18px] text-muted">Administración te responde por el chat.</p>
                </div>
                <button type="button" onClick={onOpenChat} className="ios-press h-11 shrink-0 flex items-center">
                    <span className="h-8 px-3.5 rounded-full bg-ink text-white text-[15px] font-semibold flex items-center">Escribir</span>
                </button>
            </div>
        </Sheet>
    )
}

// --- MODAL DE LECTURA Y CONFIRMACIÓN DE DOCUMENTOS ---
function DocumentFillingModal({ docId, category, fichaId, existingData, fullFichaData, status = 'locked', onClose, onSave }: any) {
    const supabase = createClient()
    const safeExistingData = existingData && Object.keys(existingData).length > 0 ? existingData : EMPTY_DOC_DATA
    const [checks, setChecks] = useState<Record<string, boolean>>(safeExistingData)
    const [manualFields, setManualFields] = useState<Record<string, string>>({})
    const [saving, setSaving] = useState(false)
    const content = DOC_CONTENT[docId] ?? EMPTY_DOC_CONTENT
    const showChecklist = content.length > 0
    const hasManualFields = DOCS_WITH_MANUAL_FIELDS.has(docId)
    const isCompleted = status === 'completed'
    const isHorizontal = ['capacitacion', 'epp'].includes(docId)
    const [scale, setScale] = useState(1)
    const [modalStep, setModalStep] = useState<'checklist' | 'form' | 'preview'>(showChecklist && !isCompleted ? 'checklist' : hasManualFields ? 'form' : 'preview')
    const isChecklistStep = showChecklist && modalStep === 'checklist'
    const isFormStep = hasManualFields && modalStep === 'form'
    const checklistSelectedCount = content.filter((_, idx) => checks[`topic_${idx}`]).length
    const allChecked = content.length > 0 && checklistSelectedCount === content.length

    useEffect(() => {
        const normalizedChecks = (content || []).reduce((acc, _, idx) => {
            acc[`topic_${idx}`] = !!safeExistingData?.[`topic_${idx}`]
            return acc
        }, {} as Record<string, boolean>)

        setChecks(showChecklist ? normalizedChecks : safeExistingData)
        setManualFields(buildDocumentFormState(docId, safeExistingData))
    }, [docId, safeExistingData, showChecklist, content])

    useEffect(() => {
        setModalStep(showChecklist && !isCompleted ? 'checklist' : hasManualFields ? 'form' : 'preview')
    }, [docId, showChecklist, isCompleted, hasManualFields])
    
    useEffect(() => {
        const updateScale = () => {
            const width = window.innerWidth
            if (width < 640) setScale(isHorizontal ? 0.34 : 0.45)
            else if (width < 1024) setScale(isHorizontal ? 0.48 : 0.65)
            else if (showChecklist && !isChecklistStep) setScale(isHorizontal ? 0.68 : 0.9)
            else if (showChecklist) setScale(isHorizontal ? 0.58 : 0.82)
            else setScale(isHorizontal ? 0.68 : 0.9)
        }
        updateScale()
        window.addEventListener('resize', updateScale)
        return () => window.removeEventListener('resize', updateScale)
    }, [showChecklist, isHorizontal, isChecklistStep])

    const previewFichaData = fullFichaData ? {
        ...fullFichaData,
        doc_states: {
            ...(fullFichaData.doc_states || {}),
            [docId]: {
                ...((fullFichaData.doc_states || {})[docId] || {}),
                data: buildDocumentPayload(docId, checks, manualFields, ((fullFichaData.doc_states || {})[docId]?.data || safeExistingData))
            }
        }
    } : fullFichaData

    const renderPrintablePreview = () => {
        const props = { ficha: previewFichaData }
        switch (docId) {
            // SSOMA
            case 'risst': return <CargoRisstPrintable {...props} />
            case 'capacitacion': return <RegistroCapacitacionPrintable {...props} />
            case 'epp': return <EntregaEppPrintable {...props} />
            case 'iperc': return <ActaEntregaIpercPrintable {...props} />
            case 'induccion': return <InduccionHombreNuevoPrintable {...props} /> 
            case 'acta_derecho': return <ActaDerechoSaberPrintable {...props} />
            case 'ficha_covid': return <FichaSintomatologicaPrintable {...props} />
            case 'acta_acatamiento': return <ActaAcatamientoPrintable {...props} />
            case 'acta_emo': return <ActaEntregaResultadosEmoPrintable {...props} />
            case 'rec_sst': return <CargoRecomendacionesPrintable {...props} />
            // RRHH
            case 'cargo_rit': return <CargoRitPrintable {...props} />
            case 'cargo_politica_prevencion': return <CargoPoliticaPrevencionPrintable {...props} />
            default: return null
        }
    }

    const toggleCheck = (idx: number) => { setChecks(prev => ({ ...prev, [`topic_${idx}`]: !prev[`topic_${idx}`] })) }
    const setAllChecks = (checked: boolean) => {
        setChecks(content.reduce((acc, _, idx) => {
            acc[`topic_${idx}`] = checked
            return acc
        }, {} as Record<string, boolean>))
    }

    const handleSave = async () => {
        setSaving(true)
        try {
            const { data: currentFicha } = await supabase.from('fichas').select('doc_states').eq('id', fichaId).single()
            const currentStates = currentFicha?.doc_states || {}
            const dataToSave = buildDocumentPayload(docId, checks, manualFields, currentStates?.[docId]?.data || safeExistingData)

            const newStates = {
                ...currentStates,
                [docId]: {
                    ...(currentStates?.[docId] || {}),
                    status: 'completed',
                    data: dataToSave,
                    completed_at: new Date().toISOString()
                }
            }
            const { error } = await supabase.from('fichas').update({ doc_states: newStates }).eq('id', fichaId)
            if (error) throw error
            toast.success(isCompleted ? "Documento actualizado correctamente" : "Documento guardado y firmado correctamente")
            onSave()
        } catch (e) { toast.error("Error al guardar") } finally { setSaving(false) }
    }

    const docLabel = category === 'rrhh' ? DOC_LABELS_RRHH[docId] : DOC_LABELS_SSOMA_CLEAN[docId]

    const pasos = (showChecklist ? 1 : 0) + (hasManualFields ? 1 : 0) + 1
    const pasoActual = isChecklistStep ? 1 : isFormStep ? (showChecklist ? 2 : 1) : pasos
    const accion = isChecklistStep ? (hasManualFields ? 'Continuar a datos' : 'Continuar al documento')
        : isFormStep ? 'Ver cómo quedará'
        : isCompleted ? 'Guardar cambios'
        : showChecklist ? 'Firmar y guardar'
        : 'Confirmar lectura y firmar'
    const alAvanzar = isChecklistStep ? () => setModalStep(hasManualFields ? 'form' : 'preview') : isFormStep ? () => setModalStep('preview') : handleSave

    return (
        <motion.div className="ios-ui fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={docLabel}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: EASE_IOS }}>
            <div className="absolute inset-0 bg-ink/45" onClick={onClose} />
            <motion.section
                initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 40, stiffness: 380 }}
                className={`absolute inset-x-0 bottom-0 top-[calc(12px+env(safe-area-inset-top))] mx-auto ${isHorizontal ? 'max-w-5xl' : 'max-w-3xl'} rounded-t-xl bg-bone flex flex-col overflow-hidden`}
            >
                <div className="pt-1.5 flex justify-center shrink-0" aria-hidden><span className="w-9 h-[5px] rounded-full bg-[#C9CDD3]" /></div>
                <div className="flex items-center justify-between h-[50px] px-4 shrink-0">
                    <button type="button" onClick={onClose} className="min-h-[44px] text-[17px] text-ink">Cerrar</button>
                    {pasos > 1 && <span className="text-[13px] font-medium text-muted tnum">Paso {pasoActual} de {pasos}</span>}
                </div>
                <div className="px-4 pb-3 shrink-0">
                    <p className="text-[13px] leading-[18px] font-medium text-muted">{category === 'rrhh' ? 'RRHH' : 'SSOMA'}</p>
                    <h2 className="text-[22px] leading-7 font-semibold text-ink">{docLabel}</h2>
                    <p className="mt-0.5 text-[15px] leading-5 text-muted">
                        {isCompleted
                            ? 'Ya lo firmaste. Puedes revisarlo, corregir tus marcas y volver a guardarlo.'
                            : isChecklistStep
                                ? 'Marca lo que corresponde. Luego verás el documento para firmarlo.'
                                : isFormStep
                                    ? 'Completa los datos que pide el documento.'
                                    : 'Lee el documento con tus datos antes de firmarlo.'}
                    </p>
                </div>

                <div className="flex-1 overflow-auto">
                    {isChecklistStep ? (
                        <div className="px-4 pb-6">
                            <div className="flex items-center justify-between px-4 mb-1.5">
                                <span className="text-[13px] leading-[18px] font-medium text-muted tnum">{checklistSelectedCount} de {content.length} marcados</span>
                                <button type="button" onClick={() => setAllChecks(!allChecked)} className="min-h-[44px] text-[15px] font-medium text-ink">
                                    {allChecked ? 'Quitar marcas' : 'Marcar todo'}
                                </button>
                            </div>
                            <div className="rounded-xl bg-paper overflow-hidden">
                                {content.map((text, idx) => {
                                    const isChecked = !!checks[`topic_${idx}`]
                                    return (
                                        <button key={idx} type="button" role="checkbox" aria-checked={isChecked} onClick={() => toggleCheck(idx)}
                                            className="ios-row w-full flex items-start gap-3 pl-4 text-left active:bg-linen/70">
                                            <span className={`mt-3 w-6 h-6 shrink-0 rounded-full border-2 flex items-center justify-center transition-colors ${isChecked ? 'bg-ink border-ink text-white' : 'border-ash'}`}>
                                                {isChecked && <Check size={14} strokeWidth={3} />}
                                            </span>
                                            <span className="ios-row-body flex-1 py-3 pr-4 text-[17px] leading-[22px] text-ink">{text}</span>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    ) : isFormStep ? (
                        <div className="px-4 pb-6">
                            <div className="rounded-xl bg-paper p-4">
                                <ManualDocumentForm docId={docId} values={manualFields} onChange={setManualFields} />
                            </div>
                        </div>
                    ) : (
                        <div className="min-h-full flex items-start justify-center p-3 md:p-6 overflow-auto">
                            <div style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }} className="bg-white shadow-[0_2px_12px_rgba(17,20,24,0.12)] pointer-events-none select-none origin-top">
                                {renderPrintablePreview()}
                            </div>
                        </div>
                    )}
                </div>

                <div className="ios-blur shrink-0 border-t-[0.5px] border-ink/15 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
                    {!isChecklistStep && !isFormStep && (
                        <p className="mb-3 text-[13px] leading-[18px] text-muted">
                            {isCompleted
                                ? 'Se guardará una nueva versión con tus cambios.'
                                : 'Al firmar declaras que leíste, entendiste y recibiste este documento con tus datos y tu firma digital.'}
                        </p>
                    )}
                    <div className="flex gap-3">
                        {(showChecklist || hasManualFields) && !isChecklistStep && !isFormStep && (
                            <SecondaryButton className="!w-auto shrink-0 px-4" onClick={() => setModalStep(hasManualFields ? 'form' : 'checklist')}>
                                {hasManualFields ? 'Editar datos' : 'Editar marcas'}
                            </SecondaryButton>
                        )}
                        {isFormStep && showChecklist && (
                            <SecondaryButton className="!w-auto shrink-0 px-4" onClick={() => setModalStep('checklist')}>Atrás</SecondaryButton>
                        )}
                        <PrimaryButton onClick={alAvanzar} loading={saving}>{accion}</PrimaryButton>
                    </div>
                </div>
            </motion.section>
        </motion.div>
    )
}

function ManualDocumentForm({ docId, values, onChange }: { docId: string; values: Record<string, string>; onChange: (next: Record<string, string>) => void }) {
    const updateField = (key: string, value: string) => {
        onChange({ ...values, [key]: value })
    }

    const renderYesNo = (key: string) => (
        <div className="flex flex-wrap gap-2">
            {['si', 'no'].map((option) => (
                <button
                    key={option}
                    type="button"
                    onClick={() => updateField(key, option)}
                    className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors ${values[key] === option ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-200'}`}
                >
                    {option === 'si' ? 'Si' : 'No'}
                </button>
            ))}
        </div>
    )

    if (docId === 'ficha_covid') {
        return (
            <div className="space-y-6">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Datos manuales</p>
                    <h4 className="text-lg font-bold text-slate-900">Completa la ficha sintomatologica</h4>
                    <p className="text-sm text-slate-500 mt-1">Estos datos llenaran digitalmente el formato COVID antes de enviarlo.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="text-xs font-semibold text-slate-500">Area de trabajo
                        <input type="text" value={values.area_trabajo || ''} onChange={(e) => updateField('area_trabajo', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                    <label className="text-xs font-semibold text-slate-500">Celular
                        <input type="text" value={values.celular || ''} onChange={(e) => updateField('celular', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                    <label className="md:col-span-2 text-xs font-semibold text-slate-500">Direccion domiciliaria
                        <input type="text" value={values.direccion_domicilio || ''} onChange={(e) => updateField('direccion_domicilio', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                </div>

                <div className="space-y-3">
                    <div>
                        <h5 className="text-sm font-bold text-slate-900">Sintomas en los ultimos 10 dias</h5>
                        <p className="text-xs text-slate-500 mt-1">Marca "Si" o "No" para cada pregunta.</p>
                    </div>
                    {[
                        ['symptom_1', 'Sensacion de alza termica, fiebre o malestar'],
                        ['symptom_2', 'Dolor de garganta, tos, estornudos o dificultad para respirar'],
                        ['symptom_3', 'Dolor de cabeza, diarrea o congestion nasal'],
                        ['symptom_4', 'Perdida del gusto y/o del olfato'],
                        ['symptom_5', 'Contacto con caso confirmado de COVID-19'],
                    ].map(([key, label]) => (
                        <div key={key} className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                            <span className="text-sm font-medium text-slate-700">{label}</span>
                            {renderYesNo(key)}
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70">
                        <p className="text-sm font-bold text-slate-900 mb-3">Tomas alguna medicacion?</p>
                        <div className="mb-3">{renderYesNo('medicacion_toma')}</div>
                        <label className="text-xs font-semibold text-slate-500">Detalle de medicacion
                            <input type="text" value={values.medicacion_detalle || ''} onChange={(e) => updateField('medicacion_detalle', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                        </label>
                    </div>

                    <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70">
                        <p className="text-sm font-bold text-slate-900 mb-3">Perteneces a grupo de riesgo?</p>
                        {renderYesNo('grupo_riesgo')}
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70">
                    <p className="text-sm font-bold text-slate-900 mb-3">Factores de riesgo</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {[
                            ['risk_mayor_65', 'Mayor de 65 anos'],
                            ['risk_cancer', 'Cancer'],
                            ['risk_renal', 'Enfermedad renal cronica'],
                            ['risk_pulmonar', 'Enfermedad pulmonar cronica'],
                            ['risk_cardiaca', 'Afecciones cardiacas'],
                            ['risk_dm', 'Diabetes mellitus'],
                            ['risk_obesidad', 'Obesidad'],
                            ['risk_inmuno', 'Inmunosupresion'],
                            ['risk_trasplante', 'Trasplante de organos'],
                            ['risk_cerebro', 'Enfermedad cerebrovascular'],
                            ['risk_hipertension', 'Hipertension arterial'],
                            ['risk_down', 'Sindrome de Down'],
                            ['risk_embarazo', 'Embarazo'],
                            ['risk_vih', 'VIH'],
                            ['risk_otros', 'Otros'],
                        ].map(([key, label]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => updateField(key, values[key] === 'si' ? 'no' : 'si')}
                                className={`flex items-center justify-between rounded-xl border px-3 py-3 text-sm font-medium transition-colors ${values[key] === 'si' ? 'bg-blue-50 border-blue-200 text-blue-800' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-200'}`}
                            >
                                <span>{label}</span>
                                <span className={`w-5 h-5 rounded-md border flex items-center justify-center text-[11px] font-black ${values[key] === 'si' ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 text-transparent'}`}>X</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="text-xs font-semibold text-slate-500">Dosis de vacuna / observacion
                        <input type="text" value={values.vacunas_dosis || ''} onChange={(e) => updateField('vacunas_dosis', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                    <label className="text-xs font-semibold text-slate-500">Fecha del documento
                        <input type="date" value={values.fecha_documento || ''} onChange={(e) => updateField('fecha_documento', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                </div>
            </div>
        )
    }

    if (docId === 'acta_emo') {
        return (
            <div className="space-y-6">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Datos manuales</p>
                    <h4 className="text-lg font-bold text-slate-900">Completa los campos del acta EMO</h4>
                    <p className="text-sm text-slate-500 mt-1">Se usaran para rellenar el formato de entrega de resultados del examen medico ocupacional.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                        ['cargo', 'Cargo', 'text'],
                        ['area', 'Area', 'text'],
                        ['sede_obra', 'Sede / obra', 'text'],
                        ['fecha_evaluacion', 'Fecha de evaluacion', 'date'],
                        ['fecha_documento', 'Fecha del documento', 'date'],
                        ['medico_ocupacional', 'Medico ocupacional', 'text'],
                    ].map(([key, label, type]) => (
                        <label key={key} className="text-xs font-semibold text-slate-500">
                            {label}
                            <input type={type} value={values[key] || ''} onChange={(e) => updateField(key, e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                        </label>
                    ))}
                </div>
            </div>
        )
    }

    if (docId === 'acta_acatamiento' || docId === 'rec_sst') {
        return (
            <div className="space-y-6">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Datos manuales</p>
                    <h4 className="text-lg font-bold text-slate-900">{docId === 'acta_acatamiento' ? 'Completa el acta de acatamiento' : 'Completa el cargo de recomendaciones'}</h4>
                    <p className="text-sm text-slate-500 mt-1">La fecha se reflejara directamente en la version digital del documento.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="text-xs font-semibold text-slate-500">Fecha del documento
                        <input type="date" value={values.fecha_documento || ''} onChange={(e) => updateField('fecha_documento', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                </div>
            </div>
        )
    }

    if (docId === 'epp') {
        return (
            <div className="space-y-6">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Datos manuales</p>
                    <h4 className="text-lg font-bold text-slate-900">Completa las fechas de entrega y el responsable</h4>
                    <p className="text-sm text-slate-500 mt-1">Las celdas de firma se mostrarán como conformidad digital al guardar el documento.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="text-xs font-semibold text-slate-500">Obra
                        <input type="text" value={values.obra || ''} onChange={(e) => updateField('obra', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                </div>

                <div className="space-y-4 max-h-[52vh] overflow-auto pr-1">
                    {EPP_ITEMS.map((item, rowIndex) => (
                        <div key={item} className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70">
                            <p className="text-sm font-bold text-slate-800 mb-3">{item}</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                                {[1, 2, 3, 4].map((delivery) => (
                                    <label key={delivery} className="text-xs font-semibold text-slate-500">
                                        {`${delivery}ra entrega`.replace('3ra', '3ra').replace('4ra', '4ta')}
                                        <input
                                            type="date"
                                            value={values[`epp_${rowIndex}_delivery_${delivery}_date`] || ''}
                                            onChange={(e) => updateField(`epp_${rowIndex}_delivery_${delivery}_date`, e.target.value)}
                                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                                        />
                                    </label>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="text-xs font-semibold text-slate-500">Responsable - Nombre
                        <input type="text" value={values.responsable_nombre || ''} onChange={(e) => updateField('responsable_nombre', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                    <label className="text-xs font-semibold text-slate-500">Responsable - Cargo
                        <input type="text" value={values.responsable_cargo || ''} onChange={(e) => updateField('responsable_cargo', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                    <label className="text-xs font-semibold text-slate-500">Responsable - Fecha
                        <input type="date" value={values.responsable_fecha || ''} onChange={(e) => updateField('responsable_fecha', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                    <label className="text-xs font-semibold text-slate-500">Responsable - Firma (texto)
                        <input type="text" value={values.responsable_firma_texto || ''} onChange={(e) => updateField('responsable_firma_texto', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                </div>
            </div>
        )
    }

    if (docId === 'capacitacion') {
        return (
            <div className="space-y-6">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Datos manuales</p>
                    <h4 className="text-lg font-bold text-slate-900">Completa los campos del registro</h4>
                    <p className="text-sm text-slate-500 mt-1">Esto llenará los espacios en blanco del formato antes de la firma final.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                        ['cantidad_trabajadores', 'N° trabajadores en el centro laboral', 'text'],
                        ['otros_detalle', 'Otros (especificar)', 'text'],
                        ['lugar', 'Lugar', 'text'],
                        ['tema', 'Tema', 'text'],
                        ['fecha', 'Fecha', 'date'],
                        ['hora_inicio', 'Hora inicio', 'time'],
                        ['hora_fin', 'Hora fin', 'time'],
                        ['total_horas', 'Total horas', 'text'],
                        ['capacitador_nombre', 'Nombre del capacitador', 'text'],
                        ['capacitador_firma_texto', 'Firma del capacitador (texto)', 'text'],
                        ['responsable_nombre', 'Responsable del registro - nombre', 'text'],
                        ['responsable_cargo', 'Responsable del registro - cargo', 'text'],
                        ['responsable_fecha', 'Responsable del registro - fecha', 'date'],
                        ['responsable_firma_texto', 'Responsable del registro - firma (texto)', 'text'],
                    ].map(([key, label, type]) => (
                        <label key={key} className="text-xs font-semibold text-slate-500">
                            {label}
                            <input type={type} value={values[key] || ''} onChange={(e) => updateField(key, e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                        </label>
                    ))}
                    <label className="md:col-span-2 text-xs font-semibold text-slate-500">Observaciones
                        <textarea value={values.observaciones || ''} onChange={(e) => updateField('observaciones', e.target.value)} rows={4} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 resize-y" />
                    </label>
                </div>
            </div>
        )
    }

    if (docId === 'ficha_covid') {
        return (
            <div className="space-y-6">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Datos manuales</p>
                    <h4 className="text-lg font-bold text-slate-900">Completa la ficha sintomatológica</h4>
                    <p className="text-sm text-slate-500 mt-1">Estos datos llenarán digitalmente el formato COVID antes de enviarlo.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="text-xs font-semibold text-slate-500">Área de trabajo
                        <input type="text" value={values.area_trabajo || ''} onChange={(e) => updateField('area_trabajo', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                    <label className="text-xs font-semibold text-slate-500">Celular
                        <input type="text" value={values.celular || ''} onChange={(e) => updateField('celular', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                    <label className="md:col-span-2 text-xs font-semibold text-slate-500">Dirección domiciliaria
                        <input type="text" value={values.direccion_domicilio || ''} onChange={(e) => updateField('direccion_domicilio', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                </div>

                <div className="space-y-3">
                    <div>
                        <h5 className="text-sm font-bold text-slate-900">Síntomas en los últimos 10 días</h5>
                        <p className="text-xs text-slate-500 mt-1">Marca "Sí" o "No" para cada pregunta.</p>
                    </div>
                    {[
                        ['symptom_1', 'Sensación de alza térmica, fiebre o malestar'],
                        ['symptom_2', 'Dolor de garganta, tos, estornudos o dificultad para respirar'],
                        ['symptom_3', 'Dolor de cabeza, diarrea o congestión nasal'],
                        ['symptom_4', 'Pérdida del gusto y/o del olfato'],
                        ['symptom_5', 'Contacto con caso confirmado de COVID-19'],
                    ].map(([key, label]) => (
                        <div key={key} className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                            <span className="text-sm font-medium text-slate-700">{label}</span>
                            <div className="flex flex-wrap gap-2">
                                {['si', 'no'].map((option) => (
                                    <button
                                        key={option}
                                        type="button"
                                        onClick={() => updateField(key, option)}
                                        className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors ${values[key] === option ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-200'}`}
                                    >
                                        {option === 'si' ? 'Sí' : 'No'}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70">
                        <p className="text-sm font-bold text-slate-900 mb-3">¿Tomas alguna medicación?</p>
                        <div className="flex flex-wrap gap-2 mb-3">
                            {['si', 'no'].map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    onClick={() => updateField('medicacion_toma', option)}
                                    className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors ${values.medicacion_toma === option ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-200'}`}
                                >
                                    {option === 'si' ? 'Sí' : 'No'}
                                </button>
                            ))}
                        </div>
                        <label className="text-xs font-semibold text-slate-500">Detalle de medicación
                            <input type="text" value={values.medicacion_detalle || ''} onChange={(e) => updateField('medicacion_detalle', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                        </label>
                    </div>

                    <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70">
                        <p className="text-sm font-bold text-slate-900 mb-3">¿Perteneces a grupo de riesgo?</p>
                        <div className="flex flex-wrap gap-2">
                            {['si', 'no'].map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    onClick={() => updateField('grupo_riesgo', option)}
                                    className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors ${values.grupo_riesgo === option ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-200'}`}
                                >
                                    {option === 'si' ? 'Sí' : 'No'}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70">
                    <p className="text-sm font-bold text-slate-900 mb-3">Factores de riesgo</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {[
                            ['risk_mayor_65', 'Mayor de 65 años'],
                            ['risk_cancer', 'Cáncer'],
                            ['risk_renal', 'Enfermedad renal crónica'],
                            ['risk_pulmonar', 'Enfermedad pulmonar crónica'],
                            ['risk_cardiaca', 'Afecciones cardíacas'],
                            ['risk_dm', 'Diabetes mellitus'],
                            ['risk_obesidad', 'Obesidad'],
                            ['risk_inmuno', 'Inmunosupresión'],
                            ['risk_trasplante', 'Trasplante de órganos'],
                            ['risk_cerebro', 'Enfermedad cerebrovascular'],
                            ['risk_hipertension', 'Hipertensión arterial'],
                            ['risk_down', 'Síndrome de Down'],
                            ['risk_embarazo', 'Embarazo'],
                            ['risk_vih', 'VIH'],
                            ['risk_otros', 'Otros'],
                        ].map(([key, label]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => updateField(key, values[key] === 'si' ? 'no' : 'si')}
                                className={`flex items-center justify-between rounded-xl border px-3 py-3 text-sm font-medium transition-colors ${values[key] === 'si' ? 'bg-blue-50 border-blue-200 text-blue-800' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-200'}`}
                            >
                                <span>{label}</span>
                                <span className={`w-5 h-5 rounded-md border flex items-center justify-center text-[11px] font-black ${values[key] === 'si' ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 text-transparent'}`}>X</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="text-xs font-semibold text-slate-500">Dosis de vacuna / observación
                        <input type="text" value={values.vacunas_dosis || ''} onChange={(e) => updateField('vacunas_dosis', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                    <label className="text-xs font-semibold text-slate-500">Fecha del documento
                        <input type="date" value={values.fecha_documento || ''} onChange={(e) => updateField('fecha_documento', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                </div>
            </div>
        )
    }

    if (docId === 'acta_emo') {
        return (
            <div className="space-y-6">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Datos manuales</p>
                    <h4 className="text-lg font-bold text-slate-900">Completa los campos del acta EMO</h4>
                    <p className="text-sm text-slate-500 mt-1">Se usarán para rellenar el formato de entrega de resultados del examen médico ocupacional.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                        ['cargo', 'Cargo', 'text'],
                        ['area', 'Área', 'text'],
                        ['sede_obra', 'Sede / obra', 'text'],
                        ['fecha_evaluacion', 'Fecha de evaluación', 'date'],
                        ['fecha_documento', 'Fecha del documento', 'date'],
                        ['medico_ocupacional', 'Médico ocupacional', 'text'],
                    ].map(([key, label, type]) => (
                        <label key={key} className="text-xs font-semibold text-slate-500">
                            {label}
                            <input type={type} value={values[key] || ''} onChange={(e) => updateField(key, e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                        </label>
                    ))}
                </div>
            </div>
        )
    }

    if (docId === 'acta_acatamiento' || docId === 'rec_sst') {
        return (
            <div className="space-y-6">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Datos manuales</p>
                    <h4 className="text-lg font-bold text-slate-900">{docId === 'acta_acatamiento' ? 'Completa el acta de acatamiento' : 'Completa el cargo de recomendaciones'}</h4>
                    <p className="text-sm text-slate-500 mt-1">La fecha se reflejará directamente en la versión digital del documento.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="text-xs font-semibold text-slate-500">Fecha del documento
                        <input type="date" value={values.fecha_documento || ''} onChange={(e) => updateField('fecha_documento', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10" />
                    </label>
                </div>
            </div>
        )
    }

    return null
}

// --- MODAL DE DESCARGA OBLIGATORIA (RISST) ---
function DownloadModal({ data, queueCount, onDownload, userName }: any) {
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            
            <motion.div 
                initial={{ scale: 0.9, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.9, y: 20, opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="bg-white w-full max-w-md rounded-3xl shadow-2xl relative z-10 overflow-hidden border border-white/20"
            >
                <div className="bg-gradient-to-r from-indigo-600 to-blue-600 p-6 text-center relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-full bg-white/10 opacity-30 pattern-grid-lg"></div>
                    <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-white/30 shadow-lg relative z-10">
                        <FileCheck size={40} className="text-white drop-shadow-md" />
                    </div>
                    <h2 className="text-2xl font-bold text-white relative z-10">Documento Importante</h2>
                    <p className="text-blue-100 text-sm mt-1 relative z-10">Acción requerida inmediata</p>
                    {queueCount > 1 && <span className="absolute top-4 right-4 bg-white/20 px-2 py-0.5 rounded-lg text-white text-xs font-bold border border-white/30">Faltan {queueCount}</span>}
                </div>

                <div className="p-8 text-center space-y-6">
                    <div className="space-y-2">
                        <p className="text-slate-800 font-medium text-lg">Hola <span className="font-bold text-indigo-600">{userName}</span>,</p>
                        <p className="text-slate-500 text-sm leading-relaxed">Se te ha enviado el siguiente documento obligatorio:</p>
                    </div>

                    <div className="bg-indigo-50 rounded-2xl p-4 flex items-center gap-4 text-left border border-indigo-100">
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm text-emerald-500 shrink-0"><FileText size={24} /></div>
                        <div>
                            <p className="font-bold text-slate-800 text-sm">{data.label}</p>
                            <p className="text-xs text-slate-500 truncate w-48">{data.file}</p>
                        </div>
                    </div>

                    <button 
                        onClick={onDownload}
                        className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold shadow-xl shadow-slate-900/20 transition-all transform active:scale-[0.98] flex items-center justify-center gap-3 group"
                    >
                        <span className="bg-white/20 p-1.5 rounded-lg group-hover:bg-white/30 transition-colors"><Download size={20} /></span>
                        DESCARGAR Y CONFIRMAR
                    </button>
                    
                    <p className="text-[10px] text-slate-400">Al descargar, confirmas la recepción digital de este documento.</p>
                </div>
            </motion.div>
        </div>
    )
}

/** En Navidad pone la cabecera sobre la banda roja; el resto del año no cambia nada. */
function CabeceraNavidad({ activa, casa, children }: { activa: boolean; casa: boolean; children: React.ReactNode }) {
    return activa ? <BandaNavidad casa={casa}>{children}</BandaNavidad> : <>{children}</>
}
