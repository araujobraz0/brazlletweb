import type { Session, User } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'

type AuthValue = {
  session: Session | null
  user: User | null
  /** Ainda descobrindo se ha alguem logado (primeira carga da pagina). */
  carregando: boolean
  /** Chegou pelo link de "esqueci a senha": falta definir a senha nova. */
  recuperandoSenha: boolean
  terminarRecuperacao: () => void
  sair: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [recuperandoSenha, setRecuperandoSenha] = useState(false)

  useEffect(() => {
    let ativo = true

    supabase.auth.getSession().then(({ data }) => {
      if (!ativo) return
      setSession(data.session)
      setCarregando(false)
    })

    const { data: assinatura } = supabase.auth.onAuthStateChange((evento, novaSessao) => {
      setSession(novaSessao)
      setCarregando(false)
      if (evento === 'PASSWORD_RECOVERY') setRecuperandoSenha(true)
    })

    return () => {
      ativo = false
      assinatura.subscription.unsubscribe()
    }
  }, [])

  const valor = useMemo<AuthValue>(
    () => ({
      session,
      user: session?.user ?? null,
      carregando,
      recuperandoSenha,
      terminarRecuperacao: () => setRecuperandoSenha(false),
      sair: async () => {
        await supabase.auth.signOut()
      },
    }),
    [session, carregando, recuperandoSenha]
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) throw new Error('useAuth fora do AuthProvider')
  return contexto
}
