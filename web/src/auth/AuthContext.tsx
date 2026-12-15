import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Perfil } from '../lib/types'

interface AuthCtx {
  session: Session | null
  perfil: Perfil | null
  cargando: boolean
  esPersonal: boolean
  esAdmin: boolean
  iniciarSesion: (correo: string, contrasena: string) => Promise<string | null>
  registrar: (d: { correo: string; contrasena: string; nombres: string; apellidos: string; telefono: string; direccion: string }) => Promise<string | null>
  cerrarSesion: () => Promise<void>
  avisoInactividad: boolean
}

const Ctx = createContext<AuthCtx | null>(null)
const INACTIVIDAD_MS = 30 * 60 * 1000 // RNF-04

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [cargando, setCargando] = useState(true)
  const [avisoInactividad, setAviso] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const cargarPerfil = useCallback(async (s: Session | null) => {
    if (!s) { setPerfil(null); return }
    const { data } = await supabase.from('usuario').select('*').eq('id', s.user.id).maybeSingle()
    if (data && !data.estado) { await supabase.auth.signOut(); setPerfil(null); return }
    setPerfil(data as Perfil | null)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      await cargarPerfil(data.session)
      setCargando(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      // diferido para no bloquear el callback de auth
      setTimeout(() => { void cargarPerfil(s) }, 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [cargarPerfil])

  const esPersonal = perfil?.rol === 'encargado' || perfil?.rol === 'administrador'

  // Cierre automático tras 30 min de inactividad para personal interno
  useEffect(() => {
    if (!esPersonal) return
    const reiniciar = () => {
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(async () => {
        await supabase.auth.signOut()
        setAviso(true)
      }, INACTIVIDAD_MS)
    }
    const eventos = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart']
    eventos.forEach((e) => window.addEventListener(e, reiniciar, { passive: true }))
    reiniciar()
    return () => {
      eventos.forEach((e) => window.removeEventListener(e, reiniciar))
      if (timer.current) clearTimeout(timer.current)
    }
  }, [esPersonal])

  const iniciarSesion: AuthCtx['iniciarSesion'] = async (correo, contrasena) => {
    setAviso(false)
    const { error } = await supabase.auth.signInWithPassword({ email: correo, password: contrasena })
    return error ? 'Correo o contraseña incorrectos, o la cuenta está inactiva' : null
  }

  const registrar: AuthCtx['registrar'] = async (d) => {
    const { error } = await supabase.auth.signUp({
      email: d.correo,
      password: d.contrasena,
      options: { data: { nombres: d.nombres, apellidos: d.apellidos, telefono: d.telefono, direccion: d.direccion } },
    })
    if (!error) return null
    return /registered|already/i.test(error.message) ? 'Ese correo ya está registrado' : 'No se pudo completar el registro. Intenta nuevamente'
  }

  const cerrarSesion = async () => { await supabase.auth.signOut() }

  return (
    <Ctx.Provider value={{ session, perfil, cargando, esPersonal, esAdmin: perfil?.rol === 'administrador', iniciarSesion, registrar, cerrarSesion, avisoInactividad }}>
      {children}
    </Ctx.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return c
}
