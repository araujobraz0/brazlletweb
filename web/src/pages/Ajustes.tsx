import { useNavigate } from 'react-router-dom'
import type { CSSProperties } from 'react'

import Icon from '../components/ui/Icon'
import { useAuth } from '../state/auth'
import { useFinance } from '../state/finance'
import { useTheme, type ModoTema } from '../state/theme'

export default function Ajustes() {
  const { user, sair } = useAuth()
  const { data, ocultar, alternarOcultar, premium } = useFinance()
  const { modo, definirModo } = useTheme()
  const navegar = useNavigate()

  const exportar = () => {
    const arquivo = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(arquivo)
    const link = document.createElement('a')
    link.href = url
    link.download = `brazllet-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const modos: { valor: ModoTema; rotulo: string }[] = [
    { valor: 'system', rotulo: 'Sistema' },
    { valor: 'light', rotulo: 'Claro' },
    { valor: 'dark', rotulo: 'Escuro' },
  ]

  return (
    <>
      <div className="reveal">
        <button className="link-btn" onClick={() => navegar(-1)} style={{ marginBottom: 18, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Icon name="chevronL" size={16} /> Voltar
        </button>
        <h1 className="display" style={{ fontSize: 46, letterSpacing: '-0.035em', lineHeight: 1.02 }}>
          Ajustes
        </h1>
      </div>

      <section className="section reveal" style={{ '--i': 1, marginTop: 36 } as CSSProperties}>
        <div className="section-head">
          <h2 className="section-title">Aparência</h2>
        </div>
        <div className="seg">
          {modos.map((o) => (
            <button key={o.valor} className={modo === o.valor ? 'on' : ''} onClick={() => definirModo(o.valor)}>
              {o.rotulo}
            </button>
          ))}
        </div>
        <div className="setting">
          <span>
            <b>Ocultar valores</b>
            <small>Mostra R$ •••• no lugar dos números.</small>
          </span>
          <button className={`switch ${ocultar ? 'on' : ''}`} onClick={alternarOcultar} role="switch" aria-checked={ocultar} aria-label="Ocultar valores" />
        </div>
      </section>

      <section className="section reveal" style={{ '--i': 2 } as CSSProperties}>
        <div className="section-head">
          <h2 className="section-title">Conta</h2>
          {premium.ativo ? <span className="pill">Premium</span> : null}
        </div>
        <div className="setting">
          <span>
            <b>E-mail</b>
            <small>{user?.email}</small>
          </span>
        </div>
        {premium.ativo && premium.ate ? (
          <div className="setting">
            <span>
              <b>Premium até</b>
              <small>{new Date(premium.ate).toLocaleDateString('pt-BR')}</small>
            </span>
          </div>
        ) : null}
        <div className="setting">
          <span>
            <b>Backup dos dados</b>
            <small>Baixa uma cópia completa em arquivo.</small>
          </span>
          <button className="btn ghost" style={{ height: 44, padding: '0 18px' }} onClick={exportar}>
            <Icon name="download" size={18} /> Baixar
          </button>
        </div>
      </section>

      <div className="reveal" style={{ '--i': 3, marginTop: 40 } as CSSProperties}>
        <button
          className="btn danger block"
          onClick={async () => {
            await sair()
            navegar('/login', { replace: true })
          }}
        >
          <Icon name="logout" size={18} /> Sair da conta
        </button>
      </div>
    </>
  )
}
