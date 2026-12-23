import { useEffect, type ReactNode } from 'react'
import Icon from './Icon'

type Props = {
  aberto: boolean
  onFechar: () => void
  titulo: string
  children: ReactNode
}

/** Folha que sobe de baixo (no desktop, um cartao no centro). */
export default function Sheet({ aberto, onFechar, titulo, children }: Props) {
  useEffect(() => {
    if (!aberto) return
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar()
    }
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', aoTeclar)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', aoTeclar)
    }
  }, [aberto, onFechar])

  if (!aberto) return null

  return (
    <div
      className="sheet-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onFechar()
      }}
    >
      <div className="sheet" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2 className="sheet-title">{titulo}</h2>
          <button className="icon-btn" onClick={onFechar} aria-label="Fechar">
            <Icon name="x" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
