import { useEffect, useState } from 'react'

import { useMoney } from '../../lib/useMoney'
import { useFinance } from '../../state/finance'
import { useStats } from '../../state/stats'
import { digitsToMoneyString } from '../../utils/currency'
import Icon from '../ui/Icon'
import Sheet from '../ui/Sheet'

/** O saldo do mes: um numero grande, sem caixa, e o fluxo logo abaixo. */
export default function Hero() {
  const { atualizarMes, mes } = useFinance()
  const { m, partes } = useMoney()
  const e = useStats()
  const [editando, setEditando] = useState(false)
  const [digitos, setDigitos] = useState('')

  useEffect(() => {
    if (editando) setDigitos(String(Math.round(Number(mes.salario || 0) * 100)))
  }, [editando, mes.salario])

  const p = partes(e.saldo)
  const proporcao = e.entrou > 0 ? Math.min(1, e.saiu / e.entrou) : e.saiu > 0 ? 1 : 0
  const estourou = e.saiu > e.entrou && e.saiu > 0

  const salvarSalario = () => {
    atualizarMes((mesAtual) => ({ ...mesAtual, salario: Number(digitos || 0) / 100 }))
    setEditando(false)
  }

  return (
    <section className="hero">
      <div className="eyebrow">Saldo do mês</div>
      <div className={`hero-value num ${e.saldo < 0 ? 'neg' : ''}`}>
        <span className="cur">{p.sinal}R$</span>
        {p.inteiro}
        <span className="cents">{p.centavos}</span>
      </div>

      {e.saldoAnterior !== 0 ? (
        <div className="hero-sub">
          <span>
            De meses anteriores <b className={`num ${e.saldoAnterior < 0 ? 'neg' : ''}`}>{m(e.saldoAnterior)}</b>
          </span>
          <span>
            Acumulado <b className={`num ${e.saldoAcumulado < 0 ? 'neg' : ''}`}>{m(e.saldoAcumulado)}</b>
          </span>
        </div>
      ) : null}

      <div className="flow">
        <div className="flow-item">
          <div className="flow-label">
            <span className="dot" style={{ background: 'var(--green)' }} />
            Entrou
          </div>
          <div className="flow-value num">{m(e.entrou)}</div>
        </div>
        <div className="flow-item">
          <div className="flow-label">
            <span className="dot" style={{ background: 'var(--gold-2)' }} />
            Saiu
          </div>
          <div className="flow-value num">{m(e.saiu)}</div>
        </div>
      </div>

      <div className="meter" role="img" aria-label="Quanto do que entrou já saiu">
        <span style={{ width: `${proporcao * 100}%`, background: estourou ? 'var(--red)' : undefined }} />
      </div>

      <div className="salary-line">
        <span>Salário do mês</span>
        <button onClick={() => setEditando(true)} aria-label="Editar salário">
          <span className="num">{m(e.salario)}</span>
          <Icon name="pencil" size={15} />
        </button>
      </div>

      <Sheet aberto={editando} onFechar={() => setEditando(false)} titulo="Salário do mês">
        <input
          className="money-input num in"
          inputMode="numeric"
          autoFocus
          placeholder="R$ 0,00"
          aria-label="Salário"
          value={digitos ? digitsToMoneyString(digitos) : ''}
          onChange={(ev) => setDigitos(ev.target.value.replace(/\D/g, '').slice(0, 12))}
        />
        <p className="muted" style={{ fontSize: 13, margin: '14px 0 22px' }}>
          Vale só para este mês. Para repetir nos próximos, ajuste cada mês quando precisar.
        </p>
        <button className="btn primary block" onClick={salvarSalario}>
          Salvar
        </button>
      </Sheet>
    </section>
  )
}
