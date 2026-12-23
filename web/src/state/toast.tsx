import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

type ToastValue = { avisar: (mensagem: string) => void }
const ToastContext = createContext<ToastValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<{ id: number; texto: string } | null>(null)

  const avisar = useCallback((texto: string) => {
    const id = Date.now()
    setAviso({ id, texto })
    window.setTimeout(() => setAviso((atual) => (atual?.id === id ? null : atual)), 3200)
  }, [])

  return (
    <ToastContext.Provider value={{ avisar }}>
      {children}
      {aviso ? (
        <div className="toast" key={aviso.id} role="status">
          {aviso.texto}
        </div>
      ) : null}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const contexto = useContext(ToastContext)
  if (!contexto) throw new Error('useToast fora do ToastProvider')
  return contexto
}
