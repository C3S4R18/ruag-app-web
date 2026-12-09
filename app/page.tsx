'use client'

import { PumpkinIcon, useIsHalloween } from '@/components/Seasonal'
import { useMemo, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { AnimatePresence, motion } from 'framer-motion'
import { Eye, EyeOff, Lock } from 'lucide-react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import LoginFondo from '@/components/LoginFondo'
import { EASE_IOS, Field, Group, PrimaryButton, SecondaryButton } from '@/components/worker/ios'

type ViewMode = 'login' | 'register'

type LoginState = {
  identifier: string
  password: string
}

type RegisterState = {
  dni: string
  telefono: string
  nombres: string
  apPaterno: string
  apMaterno: string
  email: string
  password: string
}

const initialRegisterState: RegisterState = {
  dni: '',
  telefono: '',
  nombres: '',
  apPaterno: '',
  apMaterno: '',
  email: '',
  password: '',
}

export default function AuthPage() {
  const halloween = useIsHalloween()
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const [view, setView] = useState<ViewMode>('login')
  const [loading, setLoading] = useState(false)
  const [login, setLogin] = useState<LoginState>({ identifier: '', password: '' })
  const [register, setRegister] = useState<RegisterState>(initialRegisterState)
  const [showLoginPassword, setShowLoginPassword] = useState(false)
  const [showRegisterPassword, setShowRegisterPassword] = useState(false)
  const [step, setStep] = useState<1 | 2>(1)

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!login.identifier.trim() || !login.password) {
      toast.error('Completa tu DNI o correo y la contraseña.')
      return
    }
    setLoading(true)

    try {
      const candidates = await resolveLoginCandidates(supabase, login.identifier)
      let lastError: string | null = null
      let loggedUserId: string | null = null

      for (const emailCandidate of candidates) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: emailCandidate,
          password: login.password,
        })

        if (!error && data.user) {
          loggedUserId = data.user.id
          lastError = null
          break
        }

        lastError = error?.message ?? 'No se pudo iniciar sesión.'
      }

      if (!loggedUserId) {
        toast.error('No se pudo iniciar sesión', {
          description: mapLoginError(lastError),
        })
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, nombres')
        .eq('id', loggedUserId)
        .single()

      toast.success(`Bienvenido, ${profile?.nombres?.split(' ')[0] || 'Usuario'}`)

      if (profile?.role === 'admin') router.push('/admin')
      else router.push('/dashboard')
    } catch (err: any) {
      const msg = err?.message || String(err || '')
      const isNetwork = /failed to fetch|networkerror|network request failed|fetch failed/i.test(msg)
      toast.error(isNetwork ? 'Sin conexión con el servidor' : 'Error al iniciar sesión', {
        description: isNetwork
          ? 'No se pudo contactar al servidor. Verifica tu conexión a internet o si el servicio de Supabase está activo.'
          : msg || 'Inténtalo de nuevo en unos segundos.',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)

    try {
      const normalizedDni = register.dni.trim()
      const normalizedTelefono = register.telefono.trim()
      const normalizedNombres = register.nombres.trim()
      const normalizedApPaterno = register.apPaterno.trim()
      const normalizedApMaterno = register.apMaterno.trim()
      const normalizedEmail = register.email.trim().toLowerCase()

      if (
        normalizedDni.length < 8 ||
        normalizedNombres.length === 0 ||
        normalizedEmail.length === 0 ||
        register.password.length < 6
      ) {
        toast.error('Faltan datos', {
          description: 'Completa los obligatorios. El DNI debe tener al menos 8 dígitos y la contraseña 6 caracteres.',
        })
        return
      }

      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('dni', normalizedDni)
        .maybeSingle()

      if (existingProfile) {
        toast.error('DNI ya registrado', {
          description: 'Ese DNI ya tiene una cuenta creada.',
        })
        return
      }

      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: register.password,
        options: {
          data: {
            nombres: normalizedNombres,
            apellido_paterno: normalizedApPaterno,
            apellido_materno: normalizedApMaterno,
            full_name: [normalizedNombres, normalizedApPaterno, normalizedApMaterno].filter(Boolean).join(' '),
            dni: normalizedDni,
            telefono: normalizedTelefono,
            role: 'obrero',
          },
        },
      })

      if (error) {
        toast.error('No se pudo crear la cuenta', {
          description: mapRegisterError(error.message),
        })
        return
      }

      if (data.user) {
        const profilePayload = {
          id: data.user.id,
          nombres: normalizedNombres,
          apellido_paterno: normalizedApPaterno,
          apellido_materno: normalizedApMaterno,
          dni: normalizedDni,
          telefono: normalizedTelefono,
          role: 'obrero',
        }

        const fichaPayload = {
          user_id: data.user.id,
          nombres: normalizedNombres,
          apellido_paterno: normalizedApPaterno,
          apellido_materno: normalizedApMaterno,
          dni: normalizedDni,
          celular: normalizedTelefono,
          correo: normalizedEmail,
        }

        const { error: profileError } = await supabase.from('profiles').upsert(profilePayload, { onConflict: 'id' })
        if (profileError) {
          toast.error('No se pudo guardar el perfil', { description: profileError.message })
          return
        }

        const { error: fichaError } = await supabase.from('fichas').upsert(fichaPayload, { onConflict: 'user_id' })
        if (fichaError) {
          toast.error('No se pudo guardar la ficha base', { description: fichaError.message })
          return
        }
      }

      setLogin({
        identifier: normalizedEmail,
        password: register.password,
      })
      setRegister(initialRegisterState)
      setStep(1)
      setView('login')

      toast.success('Cuenta creada', {
        description: 'Ya dejé tu correo y contraseña cargados para el primer ingreso.',
      })
    } finally {
      setLoading(false)
    }
  }

  const irA = (v: ViewMode) => { setView(v); setStep(1) }

  const continuarRegistro = () => {
    if (register.dni.trim().length < 8) { toast.error('El DNI debe tener al menos 8 dígitos.'); return }
    if (!register.nombres.trim() || !register.apPaterno.trim()) { toast.error('Completa tus nombres y tu apellido paterno.'); return }
    setStep(2)
  }

  const encabezado = view === 'login'
    ? { titulo: 'Bienvenido de vuelta', texto: 'Entra con tu DNI o correo para ver tus documentos, firmas y mensajes.', tituloPc: 'Inicia sesión', textoPc: 'Entra con tu DNI o tu correo.' }
    : step === 1
      ? { titulo: 'Crea tu cuenta', texto: 'Estos datos quedan vinculados a tu ficha del trabajador.', tituloPc: 'Crea tu cuenta', textoPc: 'Estos datos quedan vinculados a tu ficha del trabajador.' }
      : { titulo: 'Datos de acceso', texto: 'Con este correo y contraseña entrarás a la app.', tituloPc: 'Datos de acceso', textoPc: 'Con este correo y contraseña entrarás al portal.' }
  const pantalla = view === 'login' ? 'login' : `register-${step}`
  const olvido = () => toast.message('Habla con el administrador para recuperar el acceso.')

  const ojo = (visible: boolean, alternar: () => void) => (
    <button type="button" onClick={alternar} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      className="w-11 h-11 shrink-0 flex items-center justify-center text-hint">
      {visible ? <EyeOff size={20} strokeWidth={1.9} /> : <Eye size={20} strokeWidth={1.9} />}
    </button>
  )

  // Un solo juego de campos; el celular los pinta como lista de iOS y la PC con rótulo arriba.
  const reg = (k: keyof RegisterState, limpiar?: (v: string) => string) => ({
    value: register[k],
    onChange: (v: string) => setRegister((prev) => ({ ...prev, [k]: limpiar ? limpiar(v) : v })),
  })
  const campos: Campo[] = view === 'login' ? [
    { id: 'identifier', label: 'DNI o correo', etiquetaMovil: 'Usuario', placeholder: 'DNI o correo', placeholderPc: 'Ej. 45879632', autoComplete: 'username', autoCapitalize: 'none', anchoPc: true,
      value: login.identifier, onChange: (v) => setLogin((prev) => ({ ...prev, identifier: v })) },
    { id: 'password', label: 'Contraseña', etiquetaMovil: 'Contraseña', placeholder: 'Obligatoria', placeholderPc: 'Tu contraseña', autoComplete: 'current-password', anchoPc: true,
      type: showLoginPassword ? 'text' : 'password', value: login.password, onChange: (v) => setLogin((prev) => ({ ...prev, password: v })),
      trailing: ojo(showLoginPassword, () => setShowLoginPassword((prev) => !prev)),
      extraPc: <button type="button" onClick={olvido} className="text-[14px] font-medium text-ink underline underline-offset-[3px] decoration-ash">¿La olvidaste?</button> },
  ] : step === 1 ? [
    { id: 'dni', label: 'DNI', placeholder: 'DNI', placeholderPc: 'Ej. 45879632', inputMode: 'numeric', autoComplete: 'off', ordenPc: 1, ...reg('dni', (v) => v.replace(/\D/g, '').slice(0, 12)) },
    { id: 'nombres', label: 'Nombres completos', placeholder: 'Nombres completos', placeholderPc: 'Como figuran en tu DNI', autoComplete: 'given-name', anchoPc: true, ordenPc: 3, ...reg('nombres') },
    { id: 'apPaterno', label: 'Apellido paterno', placeholder: 'Apellido paterno', placeholderPc: '', autoComplete: 'family-name', ordenPc: 4, ...reg('apPaterno') },
    { id: 'apMaterno', label: 'Apellido materno', placeholder: 'Apellido materno', placeholderPc: '', autoComplete: 'additional-name', ordenPc: 5, ...reg('apMaterno') },
    { id: 'telefono', label: 'Celular', opcional: true, placeholder: 'Celular', placeholderPc: 'Ej. 987654321', inputMode: 'tel', autoComplete: 'tel', ordenPc: 2, ...reg('telefono', (v) => v.replace(/\D/g, '').slice(0, 9)) },
  ] : [
    { id: 'email', label: 'Correo electrónico', placeholder: 'Correo electrónico', placeholderPc: 'tu@correo.com', type: 'email', autoComplete: 'email', autoCapitalize: 'none', anchoPc: true, ...reg('email') },
    { id: 'password', label: 'Contraseña', placeholder: 'Contraseña', placeholderPc: 'Crea una contraseña', autoComplete: 'new-password', anchoPc: true,
      type: showRegisterPassword ? 'text' : 'password', ...reg('password'), trailing: ojo(showRegisterPassword, () => setShowRegisterPassword((prev) => !prev)) },
  ]
  const camposPc = [...campos].sort((a, b) => (a.ordenPc ?? 0) - (b.ordenPc ?? 0))
  const alEnviar = view === 'login' ? handleLogin : step === 1 ? (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); continuarRegistro() } : handleRegister
  const icono = (clase: string, tamaño: number) => halloween ? <PumpkinIcon size={tamaño} /> : <img src="/apple-icon.png" alt="" className={clase} />

  return (
    <div className="ios-ui relative min-h-dvh bg-ink flex justify-center md:items-center md:py-10 lg:py-20 overflow-x-hidden">
      {/* PC: plano de obra a todo el ancho, cabecera y pie */}
      <LoginFondo className="hidden lg:block absolute inset-0 w-full h-full" />
      <div aria-hidden className="hidden lg:block absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 34% 52% at 50% 48%, rgba(17,20,24,.95) 0%, rgba(17,20,24,.6) 60%, rgba(17,20,24,0) 100%), radial-gradient(ellipse 50% 40% at 85% 100%, rgba(111,227,192,.10), rgba(111,227,192,0))' }} />
      <div className="hidden lg:flex absolute top-8 inset-x-12 z-10 items-center justify-between">
        <div className="flex items-center gap-3">
          {icono('w-8 h-8 rounded-lg', 32)}
          <span className="text-[17px] font-semibold text-[#F7F8F8]">RUAG Digital</span>
        </div>
        <button type="button" onClick={olvido} className="min-h-[44px] text-[15px] font-medium text-[#F7F8F8]">¿Problemas para entrar?</button>
      </div>
      <div className="hidden lg:flex absolute bottom-3 inset-x-12 z-10 justify-between text-[13px] text-[#9AA1AB]">
        <span>© 2026 RUAG S.R.L.</span>
        <span className="flex items-center gap-1.5"><Lock size={14} strokeWidth={2} aria-hidden /> Conexión cifrada</span>
      </div>

      <div className="relative z-10 w-full max-w-[440px] min-h-dvh md:min-h-0 flex flex-col">
        {/* Celular: cabecera oscura con título grande */}
        <header className="lg:hidden px-6 pt-[calc(48px+env(safe-area-inset-top))] pb-11 md:pt-2 flex flex-col gap-9">
          <div className="flex items-center gap-3">
            {icono('w-10 h-10 rounded-[10px]', 40)}
            <span className="text-[17px] font-semibold text-[#E2E4E7]">RUAG Digital</span>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={pantalla}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.22, ease: EASE_IOS }}>
              <h1 className="text-[34px] leading-[41px] font-semibold tracking-[-0.4px] text-[#F7F8F8]">{encabezado.titulo}</h1>
              <p className="mt-2 text-[17px] leading-[22px] text-[#9AA1AB]">{encabezado.texto}</p>
            </motion.div>
          </AnimatePresence>
        </header>

        <main className="flex-1 md:flex-none bg-bone rounded-t-2xl md:rounded-2xl px-4 pt-6 pb-[calc(34px+env(safe-area-inset-bottom))] md:pb-6 lg:bg-paper lg:p-10 lg:shadow-[0_32px_80px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={pantalla} className="flex-1 flex flex-col"
              initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16, transition: { duration: 0.15 } }}
              transition={{ duration: 0.28, ease: EASE_IOS }}>
              <form onSubmit={alEnviar} className="flex-1 flex flex-col gap-2.5">
                {/* PC: encabezado dentro de la tarjeta */}
                <div className="hidden lg:block mb-[18px]">
                  {icono('w-12 h-12 rounded-xl', 48)}
                  {view === 'register' && (
                    <div className="mt-5 flex items-center gap-2.5">
                      <span className="text-[13px] font-medium text-muted tnum">Paso {step} de 2</span>
                      <span className="flex-1 grid grid-cols-2 gap-1.5" aria-hidden>
                        <span className="h-1 rounded-full bg-ink" />
                        <span className={`h-1 rounded-full ${step === 2 ? 'bg-ink' : 'bg-mist'}`} />
                      </span>
                    </div>
                  )}
                  <h1 className="mt-5 text-[28px] leading-[34px] font-semibold tracking-[-0.4px] text-ink">{encabezado.tituloPc}</h1>
                  <p className="mt-1.5 text-[15px] leading-[22px] text-muted">{encabezado.textoPc}</p>
                </div>

                {view === 'register' && <p className="lg:hidden px-4 text-[13px] leading-[18px] font-medium text-muted">Paso {step} de 2</p>}
                <Group className="lg:hidden">
                  {campos.map(({ id, etiquetaMovil, placeholder, trailing, onChange, value, type, inputMode, autoComplete, autoCapitalize }) => (
                    <Field key={id} name={id} label={etiquetaMovil} placeholder={placeholder} trailing={trailing}
                      type={type} inputMode={inputMode} autoComplete={autoComplete} autoCapitalize={autoCapitalize}
                      value={value} onChange={(e) => onChange(e.target.value)} />
                  ))}
                </Group>
                <div className="hidden lg:grid grid-cols-2 gap-x-3.5 gap-y-[18px]">
                  {camposPc.map((c) => <CampoPc key={c.id} c={c} />)}
                </div>

                {view === 'login' && (
                  <div className="lg:hidden flex justify-end">
                    <button type="button" className="min-h-[44px] px-1 text-[15px] font-medium text-ink" onClick={olvido}>¿Olvidaste tu contraseña?</button>
                  </div>
                )}
                {view === 'register' && step === 2 && <p className="px-4 lg:px-0 text-[13px] leading-[18px] text-muted">Mínimo 6 caracteres.</p>}

                <PrimaryButton type="submit" loading={loading} className={view === 'login' ? 'lg:mt-4' : 'mt-3 lg:mt-4'}>
                  {view === 'login' ? 'Entrar' : step === 1 ? 'Continuar' : 'Crear cuenta'}
                </PrimaryButton>
                {view === 'register' && step === 2 && <SecondaryButton onClick={() => setStep(1)}>Atrás</SecondaryButton>}

                <div className="flex-1 min-h-8 lg:hidden" />
                <p className="text-center text-[15px] leading-5 text-muted lg:mt-4 lg:pt-4 lg:border-t lg:border-mist-soft">
                  {view === 'login' ? '¿Aún no tienes cuenta?' : '¿Ya tienes cuenta?'}{' '}
                  <button type="button" onClick={() => irA(view === 'login' ? 'register' : 'login')} className="min-h-[44px] font-semibold text-ink">
                    {view === 'login' ? 'Crear cuenta' : 'Iniciar sesión'}
                  </button>
                </p>
              </form>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

async function resolveLoginCandidates(supabase: ReturnType<typeof createClient>, identifier: string) {
  const cleanIdentifier = identifier.trim()
  if (!cleanIdentifier) return []

  if (cleanIdentifier.includes('@')) {
    return [cleanIdentifier.toLowerCase()]
  }

  const candidates: string[] = []

  try {
    const { data } = await supabase
      .from('fichas')
      .select('correo')
      .eq('dni', cleanIdentifier)
      .maybeSingle()

    const correo = data?.correo?.trim()?.toLowerCase()
    if (correo && correo.includes('@')) candidates.push(correo)
  } catch {}

  candidates.push(`${cleanIdentifier}@ruag.sistema`)
  return [...new Set(candidates)]
}

function mapLoginError(message: string | null) {
  const raw = message ?? ''
  if (/invalid login/i.test(raw) || /invalid login credentials/i.test(raw)) {
    return 'Verifica tu DNI o correo y la contraseña.'
  }
  if (/email not confirmed/i.test(raw)) {
    return 'Tu correo aún no está confirmado.'
  }
  if (!raw) return 'Intenta nuevamente.'
  return raw
}

function mapRegisterError(message: string | null) {
  const raw = message ?? ''
  if (/already registered/i.test(raw)) {
    return 'Ese correo ya tiene una cuenta creada.'
  }
  if (/duplicate key/i.test(raw) && /dni/i.test(raw)) {
    return 'Ese DNI ya está registrado.'
  }
  if (!raw) return 'Intenta nuevamente.'
  return raw
}

/** Un campo del login/registro: se pinta como fila de iOS en el celular y con rótulo arriba en PC. */
type Campo = {
  id: string
  label: string
  etiquetaMovil?: string
  opcional?: boolean
  placeholder: string
  placeholderPc?: string
  value: string
  onChange: (v: string) => void
  type?: string
  inputMode?: InputHTMLAttributes<HTMLInputElement>['inputMode']
  autoComplete?: string
  autoCapitalize?: string
  trailing?: ReactNode
  extraPc?: ReactNode
  anchoPc?: boolean
  ordenPc?: number
}

function CampoPc({ c }: { c: Campo }) {
  const idInput = `pc-${c.id}`
  return (
    <div className={c.anchoPc ? 'col-span-2' : ''}>
      <div className="flex items-baseline justify-between mb-2">
        <label htmlFor={idInput} className="text-[14px] font-medium text-graphite">
          {c.label}{c.opcional && <span className="font-normal text-hint"> (opcional)</span>}
        </label>
        {c.extraPc}
      </div>
      <div className={`flex items-center h-12 rounded-[10px] border border-mist bg-bone transition-colors focus-within:bg-paper focus-within:border-ink focus-within:shadow-[0_0_0_4px_rgba(17,20,24,0.08)] ${c.trailing ? 'pr-1' : ''}`}>
        <input id={idInput} name={c.id} type={c.type} inputMode={c.inputMode} autoComplete={c.autoComplete} autoCapitalize={c.autoCapitalize}
          placeholder={c.placeholderPc ?? c.placeholder} value={c.value} onChange={(e) => c.onChange(e.target.value)}
          className="flex-1 min-w-0 h-full px-3.5 bg-transparent outline-none text-[16px] text-ink placeholder:text-hint" />
        {c.trailing}
      </div>
    </div>
  )
}
