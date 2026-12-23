import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import Icon from '../components/ui/Icon'
import { supabase } from '../lib/supabase'
import { useAuth } from '../state/auth'

type Modo = 'entrar' | 'criar' | 'recuperar'

function traduzirErro(mensagem: string) {
  const m = mensagem.toLowerCase()
  if (m.includes('invalid login')) return 'E-mail ou senha incorretos.'
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar. Procure o link na sua caixa de entrada.'
  if (m.includes('already registered') || m.includes('already been registered')) return 'Este e-mail já tem conta. Tente entrar.'
  if (m.includes('password should be at least')) return 'A senha precisa ter pelo menos 6 caracteres.'
  if (m.includes('rate limit') || m.includes('too many')) return 'Muitas tentativas. Aguarde um pouco e tente de novo.'
  if (m.includes('network') || m.includes('fetch')) return 'Sem conexão com o servidor. Verifique a internet.'
  return 'Não consegui concluir. Tente de novo em instantes.'
}

export default function Login() {
  const { user, carregando, recuperandoSenha } = useAuth()
  const local = useLocation()
  const destino = (local.state as { de?: string } | null)?.de || '/'

  const [modo, setModo] = useState<Modo>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  if (!carregando && recuperandoSenha) return <Navigate to="/reset-password" replace />
  if (!carregando && user) return <Navigate to={destino} replace />

  const trocarModo = (novo: Modo) => {
    setModo(novo)
    setErro('')
    setAviso('')
  }

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault()
    setErro('')
    setAviso('')

    const emailLimpo = email.trim()
    if (!emailLimpo) return setErro('Informe seu e-mail.')
    if (modo !== 'recuperar' && !senha) return setErro('Informe sua senha.')

    setOcupado(true)
    try {
      if (modo === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email: emailLimpo, password: senha })
        if (error) throw error
      } else if (modo === 'criar') {
        const { data, error } = await supabase.auth.signUp({
          email: emailLimpo,
          password: senha,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        })
        if (error) throw error
        if (!data.session) setAviso('Enviamos um link de confirmação para o seu e-mail. Abra-o para ativar a conta.')
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(emailLimpo, {
          redirectTo: `${window.location.origin}/reset-password`,
        })
        if (error) throw error
        setAviso('Se este e-mail tiver conta, enviamos o link para criar uma senha nova.')
      }
    } catch (e) {
      setErro(traduzirErro(e instanceof Error ? e.message : ''))
    } finally {
      setOcupado(false)
    }
  }

  const entrarComGoogle = async () => {
    setErro('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) setErro(traduzirErro(error.message))
  }

  const titulo =
    modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Criar conta' : 'Recuperar senha'

  return (
    <div className="auth">
      <div className="auth-mark reveal" style={{ '--i': 0 } as React.CSSProperties}>
        <img src="/icones/icone-192.png" alt="" />
        Brazllet
      </div>

      <h1 className="auth-headline reveal" style={{ '--i': 1 } as React.CSSProperties}>
        Sua carteira,
        <br />
        <em>sob controle.</em>
      </h1>
      <p className="auth-sub reveal" style={{ '--i': 2 } as React.CSSProperties}>
        {modo === 'recuperar'
          ? 'Informe seu e-mail e enviamos um link para criar uma senha nova.'
          : 'Salário, gastos, cartões e metas no mesmo lugar, em qualquer aparelho.'}
      </p>

      <form onSubmit={enviar} className="reveal" style={{ '--i': 3 } as React.CSSProperties} noValidate>
        <label className="field">
          <span>E-mail</span>
          <input
            className="input"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        {modo !== 'recuperar' ? (
          <label className="field">
            <span>Senha</span>
            <div className="pw">
              <input
                className="input"
                type={verSenha ? 'text' : 'password'}
                autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
                placeholder="Sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setVerSenha((v) => !v)}
                aria-label={verSenha ? 'Ocultar senha' : 'Mostrar senha'}
              >
                <Icon name={verSenha ? 'eyeOff' : 'eye'} size={19} />
              </button>
            </div>
          </label>
        ) : null}

        {erro ? <p className="error-text">{erro}</p> : null}
        {aviso ? <p className="ok-text">{aviso}</p> : null}

        <button className="btn primary block" type="submit" disabled={ocupado}>
          {ocupado ? <span className="spinner" /> : titulo}
        </button>

        {modo === 'entrar' ? (
          <button type="button" className="link-btn" style={{ marginTop: 14 }} onClick={() => trocarModo('recuperar')}>
            Esqueci minha senha
          </button>
        ) : null}
      </form>

      {modo !== 'recuperar' ? (
        <div className="reveal" style={{ '--i': 4 } as React.CSSProperties}>
          <div className="divider-text">ou</div>
          <button className="btn ghost block" type="button" onClick={entrarComGoogle}>
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.5-4.1 7-10.2 7-17.6z" />
              <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
              <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
            </svg>
            Continuar com Google
          </button>
        </div>
      ) : null}

      <p className="muted reveal" style={{ '--i': 5, marginTop: 28, textAlign: 'center', fontSize: 14 } as React.CSSProperties}>
        {modo === 'entrar' ? (
          <>
            Ainda não tem conta?{' '}
            <button className="link-btn" onClick={() => trocarModo('criar')}>
              Criar conta
            </button>
          </>
        ) : (
          <>
            Já tem conta?{' '}
            <button className="link-btn" onClick={() => trocarModo('entrar')}>
              Entrar
            </button>
          </>
        )}
      </p>
    </div>
  )
}
