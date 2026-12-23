import { useEffect } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import { useAuth } from '../state/auth'

/** Pouso do retorno do Google e dos links de e-mail: espera a sessao abrir. */
export default function AuthCallback() {
  const { user, carregando } = useAuth()
  const navegar = useNavigate()

  useEffect(() => {
    // Se a sessao nao abrir em alguns segundos, o link expirou: volta ao login.
    const espera = window.setTimeout(() => {
      if (!user) navegar('/login', { replace: true })
    }, 6000)
    return () => window.clearTimeout(espera)
  }, [user, navegar])

  if (!carregando && user) return <Navigate to="/" replace />

  return (
    <div className="splash" role="status" aria-label="Entrando">
      <div className="spinner" />
    </div>
  )
}
