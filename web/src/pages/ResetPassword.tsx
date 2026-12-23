import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { supabase } from '../lib/supabase'
import { useAuth } from '../state/auth'

export default function ResetPassword() {
  const { user, carregando, terminarRecuperacao } = useAuth()
  const navegar = useNavigate()
  const [senha, setSenha] = useState('')
  const [repetir, setRepetir] = useState('')
  const [erro, setErro] = useState('')
  const [pronto, setPronto] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  if (carregando) {
    return (
      <div className="splash">
        <div className="spinner" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="auth">
        <h1 className="auth-headline" style={{ fontSize: 34 }}>
          Link inválido ou expirado.
        </h1>
        <p className="auth-sub">Peça um link novo na tela de entrada, em “Esqueci minha senha”.</p>
        <Link to="/login" className="btn primary block" style={{ textDecoration: 'none' }}>
          Voltar ao login
        </Link>
      </div>
    )
  }

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault()
    setErro('')
    if (senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.')
    if (senha !== repetir) return setErro('As senhas não são iguais.')

    setOcupado(true)
    const { error } = await supabase.auth.updateUser({ password: senha })
    setOcupado(false)
    if (error) return setErro('Não consegui trocar a senha. Peça um link novo e tente de novo.')

    setPronto(true)
    terminarRecuperacao()
    window.setTimeout(() => navegar('/', { replace: true }), 1400)
  }

  return (
    <div className="auth">
      <h1 className="auth-headline" style={{ fontSize: 38 }}>
        Crie uma <em>senha nova.</em>
      </h1>
      <p className="auth-sub">Escolha uma senha que você ainda não usou por aqui.</p>

      <form onSubmit={enviar} noValidate>
        <label className="field">
          <span>Senha nova</span>
          <input className="input" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </label>
        <label className="field">
          <span>Repita a senha</span>
          <input className="input" type="password" autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} />
        </label>

        {erro ? <p className="error-text">{erro}</p> : null}
        {pronto ? <p className="ok-text">Senha alterada. Entrando…</p> : null}

        <button className="btn primary block" type="submit" disabled={ocupado || pronto}>
          {ocupado ? <span className="spinner" /> : 'Salvar senha'}
        </button>
      </form>
    </div>
  )
}
