'use client'

import { PumpkinIcon, useIsHalloween } from '@/components/Seasonal'
import { useMemo, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { AnimatePresence, motion } from 'framer-motion'
import { Eye, EyeOff } from 'lucide-react'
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
    ? { titulo: 'Bienvenido de vuelta', texto: 'Entra con tu DNI o correo para ver tus documentos, firmas y mensajes.' }
    : step === 1
      ? { titulo: 'Crea tu cuenta', texto: 'Estos datos quedan vinculados a tu ficha del trabajador.' }
      : { titulo: 'Datos de acceso', texto: 'Con este correo y contraseña entrarás a la app.' }
  const pantalla = view === 'login' ? 'login' : `register-${step}`

  const ojo = (visible: boolean, alternar: () => void) => (
    <button type="button" onClick={alternar} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      className="w-11 h-11 shrink-0 flex items-center justify-center text-hint">
      {visible ? <EyeOff size={20} strokeWidth={1.9} /> : <Eye size={20} strokeWidth={1.9} />}
    </button>
  )

  return (
    <div className="ios-ui min-h-dvh bg-ink flex justify-center md:items-center md:py-10">
      <div className="w-full max-w-[440px] min-h-dvh md:min-h-0 flex flex-col">
        <header className="px-6 pt-[calc(48px+env(safe-area-inset-top))] pb-11 md:pt-2 flex flex-col gap-9">
          <div className="flex items-center gap-3">
            {halloween
              ? <PumpkinIcon size={40} />
              : <img src="/apple-icon.png" alt="" className="w-10 h-10 rounded-[10px]" />}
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

        <main className="flex-1 md:flex-none bg-bone rounded-t-2xl md:rounded-2xl px-4 pt-6 pb-[calc(34px+env(safe-area-inset-bottom))] md:pb-6 flex flex-col overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={pantalla} className="flex-1 flex flex-col"
              initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16, transition: { duration: 0.15 } }}
              transition={{ duration: 0.28, ease: EASE_IOS }}>
              {view === 'login' ? (
                <form onSubmit={handleLogin} className="flex-1 flex flex-col gap-2.5">
                  <Group>
                    <Field label="Usuario" name="identifier" placeholder="DNI o correo" autoComplete="username" autoCapitalize="none"
                      value={login.identifier} onChange={(e) => setLogin((prev) => ({ ...prev, identifier: e.target.value }))} />
                    <Field label="Contraseña" name="password" placeholder="Obligatoria" autoComplete="current-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      value={login.password} onChange={(e) => setLogin((prev) => ({ ...prev, password: e.target.value }))}
                      trailing={ojo(showLoginPassword, () => setShowLoginPassword((prev) => !prev))} />
                  </Group>
                  <div className="flex justify-end">
                    <button type="button" className="min-h-[44px] px-1 text-[15px] font-medium text-ink"
                      onClick={() => toast.message('Habla con el administrador para recuperar el acceso.')}>
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                  <PrimaryButton type="submit" loading={loading}>Entrar</PrimaryButton>
                  <div className="flex-1 min-h-8" />
                  <p className="text-center text-[15px] leading-5 text-muted">
                    ¿Aún no tienes cuenta?{' '}
                    <button type="button" onClick={() => irA('register')} className="min-h-[44px] font-semibold text-ink">Crear cuenta</button>
                  </p>
                </form>
              ) : step === 1 ? (
                <form onSubmit={(e) => { e.preventDefault(); continuarRegistro() }} className="flex-1 flex flex-col gap-2.5">
                  <p className="px-4 text-[13px] leading-[18px] font-medium text-muted">Paso 1 de 2</p>
                  <Group>
                    <Field name="dni" placeholder="DNI" inputMode="numeric" autoComplete="off"
                      value={register.dni} onChange={(e) => setRegister((prev) => ({ ...prev, dni: e.target.value.replace(/\D/g, '').slice(0, 12) }))} />
                    <Field name="nombres" placeholder="Nombres completos" autoComplete="given-name"
                      value={register.nombres} onChange={(e) => setRegister((prev) => ({ ...prev, nombres: e.target.value }))} />
                    <Field name="apPaterno" placeholder="Apellido paterno" autoComplete="family-name"
                      value={register.apPaterno} onChange={(e) => setRegister((prev) => ({ ...prev, apPaterno: e.target.value }))} />
                    <Field name="apMaterno" placeholder="Apellido materno" autoComplete="additional-name"
                      value={register.apMaterno} onChange={(e) => setRegister((prev) => ({ ...prev, apMaterno: e.target.value }))} />
                    <Field name="telefono" placeholder="Celular" inputMode="tel" autoComplete="tel"
                      value={register.telefono} onChange={(e) => setRegister((prev) => ({ ...prev, telefono: e.target.value.replace(/\D/g, '').slice(0, 9) }))} />
                  </Group>
                  <PrimaryButton type="submit" className="mt-3">Continuar</PrimaryButton>
                  <div className="flex-1 min-h-8" />
                  <p className="text-center text-[15px] leading-5 text-muted">
                    ¿Ya tienes cuenta?{' '}
                    <button type="button" onClick={() => irA('login')} className="min-h-[44px] font-semibold text-ink">Iniciar sesión</button>
                  </p>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="flex-1 flex flex-col gap-2.5">
                  <p className="px-4 text-[13px] leading-[18px] font-medium text-muted">Paso 2 de 2</p>
                  <Group>
                    <Field name="email" type="email" placeholder="Correo electrónico" autoComplete="email" autoCapitalize="none"
                      value={register.email} onChange={(e) => setRegister((prev) => ({ ...prev, email: e.target.value }))} />
                    <Field name="password" placeholder="Contraseña" autoComplete="new-password"
                      type={showRegisterPassword ? 'text' : 'password'}
                      value={register.password} onChange={(e) => setRegister((prev) => ({ ...prev, password: e.target.value }))}
                      trailing={ojo(showRegisterPassword, () => setShowRegisterPassword((prev) => !prev))} />
                  </Group>
                  <p className="px-4 text-[13px] leading-[18px] text-muted">Mínimo 6 caracteres.</p>
                  <PrimaryButton type="submit" loading={loading} className="mt-3">Crear cuenta</PrimaryButton>
                  <SecondaryButton onClick={() => setStep(1)}>Atrás</SecondaryButton>
                  <div className="flex-1 min-h-8" />
                  <p className="text-center text-[15px] leading-5 text-muted">
                    ¿Ya tienes cuenta?{' '}
                    <button type="button" onClick={() => irA('login')} className="min-h-[44px] font-semibold text-ink">Iniciar sesión</button>
                  </p>
                </form>
              )}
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
