import { useState } from 'react'

import { anoDoMes, chaveDeMesAno, indiceDoMes, nomeDoMes } from '../../lib/util'
import { useFinance } from '../../state/finance'
import { meses } from '../../utils/dates'
import Icon from '../ui/Icon'
import Sheet from '../ui/Sheet'

/** Mes em letras grandes, com setas e um seletor de mes e ano. */
export default function MonthBar() {
  const { chave, mudarMes, irParaMes } = useFinance()
  const [aberto, setAberto] = useState(false)
  const [anoEscolhido, setAnoEscolhido] = useState(Number(anoDoMes(chave)))

  const abrir = () => {
    setAnoEscolhido(Number(anoDoMes(chave)))
    setAberto(true)
  }

  return (
    <>
      <div className="monthbar">
        <button className="month-pick" onClick={abrir} aria-label="Escolher mês">
          <span className="month-title">
            {nomeDoMes(chave)}
            <Icon name="chevronD" size={22} />
          </span>
          <span className="month-year num">{anoDoMes(chave)}</span>
        </button>
        <div className="month-nav">
          <button className="icon-btn" onClick={() => mudarMes(-1)} aria-label="Mês anterior">
            <Icon name="chevronL" />
          </button>
          <button className="icon-btn" onClick={() => mudarMes(1)} aria-label="Próximo mês">
            <Icon name="chevronR" />
          </button>
        </div>
      </div>

      <Sheet aberto={aberto} onFechar={() => setAberto(false)} titulo="Escolher mês">
        <div className="total-line" style={{ alignItems: 'center', marginBottom: 18 }}>
          <button className="icon-btn" onClick={() => setAnoEscolhido((a) => a - 1)} aria-label="Ano anterior">
            <Icon name="chevronL" />
          </button>
          <b className="display num" style={{ fontSize: 28 }}>
            {anoEscolhido}
          </b>
          <button className="icon-btn" onClick={() => setAnoEscolhido((a) => a + 1)} aria-label="Próximo ano">
            <Icon name="chevronR" />
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {meses.map((nome, indice) => {
            const alvo = chaveDeMesAno(anoEscolhido, indice)
            const atual = alvo === chave && indiceDoMes(chave) === indice
            return (
              <button
                key={nome}
                className={`chip ${atual ? 'on' : ''}`}
                style={{ padding: '14px 0', textAlign: 'center' }}
                onClick={() => {
                  irParaMes(alvo)
                  setAberto(false)
                }}
              >
                {nome.slice(0, 3)}
              </button>
            )
          })}
        </div>
      </Sheet>
    </>
  )
}
