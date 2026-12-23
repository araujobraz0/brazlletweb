import { useEffect } from 'react'
import { Link, NavLink, Outlet, useSearchParams } from 'react-router-dom'

import Icon, { type IconName } from '../ui/Icon'
import { useFinance } from '../../state/finance'
import { useLaunch } from '../../state/launch'
import { useTheme } from '../../state/theme'

const ABAS: { para: string; rotulo: string; icone: IconName; fim?: boolean }[] = [
  { para: '/', rotulo: 'Início', icone: 'home', fim: true },
  { para: '/cartoes', rotulo: 'Cartões', icone: 'card' },
  { para: '/fixos', rotulo: 'Fixos', icone: 'repeat' },
  { para: '/variaveis', rotulo: 'Variáveis', icone: 'swap' },
]

export default function Shell() {
  const { estado, erroCarga, recarregar } = useFinance()
  const { novo } = useLaunch()
  const [params, setParams] = useSearchParams()

  // Atalho do iPhone (toque duplo nas costas): abrir o site com ?novo=gasto
  // cai direto na folha de lancamento.
  useEffect(() => {
    if (estado !== 'pronto' || params.get('novo') !== 'gasto') return
    novo('saida')
    const proximo = new URLSearchParams(params)
    proximo.delete('novo')
    setParams(proximo, { replace: true })
  }, [estado, params, novo, setParams])

  if (estado === 'carregando') {
    return (
      <div className="splash" role="status" aria-label="Carregando">
        <div className="spinner" />
      </div>
    )
  }

  if (estado === 'erro') {
    return (
      <div className="auth">
        <h1 className="auth-headline" style={{ fontSize: 34 }}>
          Não consegui abrir seus dados.
        </h1>
        <p className="auth-sub">{erroCarga || 'Verifique a conexão e tente de novo.'}</p>
        <button className="btn primary block" onClick={() => recarregar()}>
          Tentar de novo
        </button>
      </div>
    )
  }

  return (
    <>
      <Topbar />
      <main className="app-main">
        <Outlet />
      </main>
      <nav className="tabbar" aria-label="Navegação principal">
        <div className="tabbar-inner">
          {ABAS.slice(0, 2).map((aba) => (
            <Aba key={aba.para} {...aba} />
          ))}
          <button className="fab" onClick={() => novo('saida')} aria-label="Novo lançamento">
            <Icon name="plus" size={26} strokeWidth={2.2} />
          </button>
          {ABAS.slice(2).map((aba) => (
            <Aba key={aba.para} {...aba} />
          ))}
        </div>
      </nav>
    </>
  )
}

function Aba({ para, rotulo, icone, fim }: (typeof ABAS)[number]) {
  return (
    <NavLink to={para} end={fim} className={({ isActive }) => `tab ${isActive ? 'active' : ''}`}>
      <Icon name={icone} size={22} />
      {rotulo}
    </NavLink>
  )
}

function Topbar() {
  const { desfazer, refazer, podeDesfazer, podeRefazer, ocultar, alternarOcultar, pendente, salvando } = useFinance()
  const { escuro, alternar } = useTheme()

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link to="/" className="brand" style={{ textDecoration: 'none' }}>
          <img src="/icones/icone-192.png" alt="" />
          Brazllet
        </Link>
        <div className="tb-actions">
          {pendente || salvando ? <span className="save-dot" title="Salvando…" /> : null}
          <button className="icon-btn" onClick={desfazer} disabled={!podeDesfazer} aria-label="Desfazer">
            <Icon name="undo" size={19} />
          </button>
          <button className="icon-btn" onClick={refazer} disabled={!podeRefazer} aria-label="Refazer">
            <Icon name="redo" size={19} />
          </button>
          <button className="icon-btn" onClick={alternarOcultar} aria-label={ocultar ? 'Mostrar valores' : 'Ocultar valores'}>
            <Icon name={ocultar ? 'eyeOff' : 'eye'} size={19} />
          </button>
          <button className="icon-btn" onClick={alternar} aria-label="Alternar tema">
            <Icon name={escuro ? 'sun' : 'moon'} size={19} />
          </button>
          <Link to="/ajustes" className="icon-btn" aria-label="Ajustes">
            <Icon name="gear" size={19} />
          </Link>
        </div>
      </div>
    </header>
  )
}
