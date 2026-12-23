import { useMemo, useState, type CSSProperties } from 'react'

import { CORES_FATIAS, iconeDaCategoria } from '../../lib/categorias'
import { useMoney } from '../../lib/useMoney'
import { useFinance } from '../../state/finance'
import { useStats } from '../../state/stats'
import { formatarDiaMes } from '../../utils/dates'
import Icon from '../ui/Icon'

// Geometria do anel: viewBox 240, traco de 26, raio medio 88.
const TAM = 240
const CENTRO = TAM / 2
const LARGURA = 26
const RAIO = 88
const CIRC = 2 * Math.PI * RAIO
const FOLGA = 5
const MINIMO_PARA_ICONE = 0.045

/** Saidas por categoria, num anel com um icone em cada fatia. */
export default function CategoryRing() {
  const { chave } = useFinance()
  const { m } = useMoney()
  const e = useStats()
  const [selecionada, setSelecionada] = useState<string | null>(null)

  const total = e.totalSaidas

  const fatias = useMemo(() => {
    const ordenadas = Object.entries(e.porCategoria)
      .filter(([, valor]) => valor > 0)
      .sort((a, b) => b[1] - a[1])

    let acumulado = 0
    return ordenadas.map(([categoria, valor], indice) => {
      const fracao = total > 0 ? valor / total : 0
      const comprimento = fracao * CIRC
      const inicio = acumulado
      acumulado += comprimento

      const visivel = comprimento - FOLGA - LARGURA
      const ponto = visivel < 1
      const dash = ponto ? 0.01 : visivel
      // A ponta arredondada sobra LARGURA/2 para cada lado do traco.
      const inicioDoTraco = ponto ? inicio + comprimento / 2 : inicio + FOLGA / 2 + LARGURA / 2
      const angulo = ((inicio + comprimento / 2) / CIRC) * 2 * Math.PI

      return {
        categoria,
        valor,
        fracao,
        ponto,
        dash,
        cor: CORES_FATIAS[indice % CORES_FATIAS.length],
        graus: (inicioDoTraco / CIRC) * 360 - 90,
        x: CENTRO + RAIO * Math.sin(angulo),
        y: CENTRO - RAIO * Math.cos(angulo),
      }
    })
  }, [e.porCategoria, total])

  if (fatias.length === 0) {
    return <p className="empty">Nenhuma saída lançada neste mês ainda.</p>
  }

  const destaque = fatias.find((f) => f.categoria === selecionada) || null
  const unica = fatias.length === 1

  const alternar = (categoria: string) => setSelecionada((atual) => (atual === categoria ? null : categoria))

  return (
    <div>
      <div className="ring-wrap">
        <svg className="ring-svg" viewBox={`0 0 ${TAM} ${TAM}`} role="img" aria-label="Gastos por categoria">
          <circle cx={CENTRO} cy={CENTRO} r={RAIO} fill="none" stroke="var(--line)" strokeWidth={LARGURA} />
          {fatias.map((f) => {
            const apagada = selecionada !== null && selecionada !== f.categoria
            return (
              <circle
                key={f.categoria}
                className="ring-seg"
                cx={CENTRO}
                cy={CENTRO}
                r={RAIO}
                fill="none"
                stroke={f.cor}
                strokeWidth={LARGURA}
                strokeLinecap="round"
                strokeDasharray={unica ? `${CIRC} ${CIRC}` : `${f.dash} ${CIRC}`}
                transform={`rotate(${unica ? -90 : f.graus} ${CENTRO} ${CENTRO})`}
                opacity={apagada ? 0.22 : 1}
                style={{ '--c': CIRC } as CSSProperties}
              />
            )
          })}
        </svg>

        {fatias.map((f, indice) => {
          if (!unica && f.fracao < MINIMO_PARA_ICONE) return null
          const apagada = selecionada !== null && selecionada !== f.categoria
          const x = unica ? CENTRO : f.x
          const y = unica ? CENTRO - RAIO : f.y
          return (
            <button
              key={f.categoria}
              className="ring-badge"
              onClick={() => alternar(f.categoria)}
              aria-label={`Destacar ${f.categoria}`}
              style={
                {
                  left: `${(x / TAM) * 100}%`,
                  top: `${(y / TAM) * 100}%`,
                  background: f.cor,
                  opacity: apagada ? 0.3 : 1,
                  '--i': indice,
                } as CSSProperties
              }
            >
              <Icon name={iconeDaCategoria(f.categoria)} size={16} strokeWidth={2} />
            </button>
          )
        })}

        <div className="ring-center">
          {destaque ? (
            <>
              <span className="k" style={{ color: destaque.cor }}>
                {destaque.categoria}
              </span>
              <span className="v num">{m(destaque.valor)}</span>
              <span className="s">{Math.round(destaque.fracao * 100)}% das saídas</span>
            </>
          ) : (
            <>
              <span className="k">Total</span>
              <span className="v num">{m(total)}</span>
              <span className="s">
                {fatias.length} {fatias.length === 1 ? 'categoria' : 'categorias'}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="legend">
        {fatias.map((f) => {
          const aberta = selecionada === f.categoria
          const itens = aberta
            ? e.saidas
                .filter((s) => (s.categoria || 'Sem categoria') === f.categoria)
                .sort((a, b) => Number(b.valor || 0) - Number(a.valor || 0))
            : []
          const maior = fatias[0].valor
          return (
            <button key={f.categoria} className="legend-row" onClick={() => alternar(f.categoria)} aria-expanded={aberta}>
              <span className="legend-ico" style={{ background: f.cor }}>
                <Icon name={iconeDaCategoria(f.categoria)} size={17} strokeWidth={2} />
              </span>
              <span>
                <div className="legend-name">{f.categoria}</div>
                <div className="legend-sub">{Math.round(f.fracao * 100)}% das saídas</div>
              </span>
              <span className="legend-val num">{m(f.valor)}</span>
              <span className="legend-bar">
                <span style={{ width: `${(f.valor / maior) * 100}%`, background: f.cor }} />
              </span>
              {aberta ? (
                <span className="legend-open">
                  {itens.map((s) => (
                    <div key={s.id}>
                      <span>
                        {s.nome} · {formatarDiaMes(s.dia, chave)}
                      </span>
                      <span className="num">{m(s.valor)}</span>
                    </div>
                  ))}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}
