import type { Session } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { getSupabase } from '../lib/supabase'
import type { UserRole } from '../types/domain'

interface AuthValue {
  session: Session | null
  role: UserRole | null
  loading: boolean
  isStaff: boolean
  isAdmin: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

/**
 * Sesión del panel administrativo. El rol se consulta a la base de datos
 * (no se confía en datos guardados en el navegador). Aun así, la protección real
 * la aplican las políticas RLS y las funciones del servidor.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [role, setRole] = useState<UserRole | null>(null)
  const [loading, setLoading] = useState(true)

  const loadRole = useCallback(async (s: Session | null) => {
    if (!s) {
      setRole(null)
      return
    }
    const { data, error } = await getSupabase().rpc('current_user_role')
    setRole(error ? null : (data ?? null))
  }, [])

  useEffect(() => {
    const supabase = getSupabase()
    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      setSession(data.session)
      await loadRole(data.session)
      if (active) setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      // Evita llamadas a Supabase dentro del callback (recomendación del SDK).
      setTimeout(() => {
        loadRole(s).finally(() => setLoading(false))
      }, 0)
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [loadRole])

  const signIn = useCallback(
    async (email: string, password: string) => {
      setLoading(true)
      try {
        const { data, error } = await getSupabase().auth.signInWithPassword({ email, password })
        if (error) throw error
        setSession(data.session)
        await loadRole(data.session)
      } finally {
        setLoading(false)
      }
    },
    [loadRole],
  )

  const signOut = useCallback(async () => {
    await getSupabase().auth.signOut()
    setSession(null)
    setRole(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        session,
        role,
        loading,
        isStaff: role === 'staff' || role === 'admin',
        isAdmin: role === 'admin',
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
