import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type ModoTema = 'system' | 'light' | 'dark'

type ThemeValue = {
  modo: ModoTema
  escuro: boolean
  definirModo: (modo: ModoTema) => void
  alternar: () => void
}

const CHAVE = 'brazllet-tema'
const ThemeContext = createContext<ThemeValue | null>(null)

function lerModo(): ModoTema {
  try {
    const salvo = localStorage.getItem(CHAVE)
    if (salvo === 'light' || salvo === 'dark' || salvo === 'system') return salvo
  } catch {
    // Armazenamento bloqueado: segue o sistema.
  }
  return 'system'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [modo, setModo] = useState<ModoTema>(lerModo)
  const [sistemaEscuro, setSistemaEscuro] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches
  )

  useEffect(() => {
    const consulta = window.matchMedia('(prefers-color-scheme: dark)')
    const aoMudar = (evento: MediaQueryListEvent) => setSistemaEscuro(evento.matches)
    consulta.addEventListener('change', aoMudar)
    return () => consulta.removeEventListener('change', aoMudar)
  }, [])

  const escuro = modo === 'dark' || (modo === 'system' && sistemaEscuro)

  useEffect(() => {
    document.documentElement.dataset.theme = escuro ? 'dark' : 'light'
  }, [escuro])

  const valor = useMemo<ThemeValue>(
    () => ({
      modo,
      escuro,
      definirModo: (novo) => {
        setModo(novo)
        try {
          localStorage.setItem(CHAVE, novo)
        } catch {
          // Sem armazenamento: vale so ate fechar a pagina.
        }
      },
      alternar: () => {
        const novo: ModoTema = escuro ? 'light' : 'dark'
        setModo(novo)
        try {
          localStorage.setItem(CHAVE, novo)
        } catch {
          // idem
        }
      },
    }),
    [modo, escuro]
  )

  return <ThemeContext.Provider value={valor}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const contexto = useContext(ThemeContext)
  if (!contexto) throw new Error('useTheme fora do ThemeProvider')
  return contexto
}
