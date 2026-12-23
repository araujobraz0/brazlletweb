// Calendario de calor dos gastos: amarelo nos dias de gasto pequeno, passando
// por laranja ate o vermelho-escuro no dia mais pesado. Os chips filtram por
// categoria e tocar num dia mostra o que foi gasto nele.
//
// So entram as saidas variaveis, que tem o dia em que aconteceram.

import { useMemo, useState, type CSSProperties } from 'react'

import { useMoney } from '../../lib/useMoney'
import { anoDoMes, indiceDoMes, nomeDoMes } from '../../lib/util'
import { useFinance } from '../../state/finance'
import { useLaunch } from '../../state/launch'
import { useStats } from '../../state/stats'
import type { SaidaItem } from '../../types'
import { getDiasNoMes } from '../../utils/dates'

const RAMPA: [number, [number, number, number]][] = [
  [0, [255, 232, 163]],
  [0.35, [255, 183, 77]],
  [0.7, [240, 98, 50]],
  [1, [176, 24, 36]],
]

function corDaRampa(t: number) {
  const x = Math.min(1, Math.max(0, t))
  for (let i = 1; i < RAMPA.length; i += 1) {
    const [fim, corFim] = RAMPA[i]
    const [inicio, corInicio] = RAMPA[i - 1]
    if (x <= fim) {
      const k = (x - inicio) / (fim - inicio || 1)
      const c = corInicio.map((v, idx) => Math.round(v + (corFim[idx] - v) * k))
      return `rgb(${c[0]}, ${c[1]}, ${c[2]})`
    }
  }
  return 'rgb(176, 24, 36)'
}

/** 1250 -> "1,3k"; 85 -> "85". Cabe na celula sem quebrar. */
function compacto(valor: number) {
  if (valor >= 1000) {
    const k = valor / 1000
    return `${k.toFixed(k >= 10 ? 0 : 1).replace('.', ',')}k`
  }
  return String(Math.round(valor))
}

const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

export default function HeatCalendar() {
  const { chave } = useFinance()
  const { m, ocultar } = useMoney()
  const { editar } = useLaunch()
  const { saidas } = useStats()
  const [filtro, setFiltro] = useState('Todas')
  const [diaAberto, setDiaAberto] = useState<number | null>(null)

  const ano = Number(anoDoMes(chave))
  const indice = indiceDoMes(chave)
  const diasNoMes = getDiasNoMes(ano, indice + 1)
  const primeiro = new Date(ano, indice, 1).getDay()
  const hoje = new Date()
  const diaDeHoje = hoje.getFullYear() === ano && hoje.getMonth() === indice ? hoje.getDate() : null

  const categoriasComGasto = useMemo(() => {
    const soma: Record<string, number> = {}
    saidas.forEach((s) => {
      if (!s.dia) return
      const c = s.categoria || 'Sem categoria'
      soma[c] = (soma[c] || 0) + Number(s.valor || 0)
    })
    return Object.entries(soma)
      .sort((a, b) => b[1] - a[1])
      .map(([c]) => c)
  }, [saidas])

  // O mes mudou e a categoria escolhida nao existe nele: volta para todas.
  const filtroEfetivo = filtro === 'Todas' || categoriasComGasto.includes(filtro) ? filtro : 'Todas'

  const { porDia, maximo, total, diaMaisPesado } = useMemo(() => {
    const mapa: Record<number, { total: number; itens: SaidaItem[] }> = {}
    let soma = 0
    saidas.forEach((s) => {
      const dia = Number(s.dia || 0)
      if (!dia || dia > diasNoMes) return
      if (filtroEfetivo !== 'Todas' && (s.categoria || 'Sem categoria') !== filtroEfetivo) return
      const v = Number(s.valor || 0)
      mapa[dia] = mapa[dia] || { total: 0, itens: [] }
      mapa[dia].total += v
      mapa[dia].itens.push(s)
      soma += v
    })
    let maior = 0
    let diaMaior: number | null = null
    Object.entries(mapa).forEach(([dia, info]) => {
      if (info.total > maior) {
        maior = info.total
        diaMaior = Number(dia)
      }
    })
    return { porDia: mapa, maximo: maior, total: soma, diaMaisPesado: diaMaior as number | null }
  }, [saidas, filtroEfetivo, diasNoMes])

  const celulas: (number | null)[] = [
    ...Array.from({ length: primeiro }, () => null),
    ...Array.from({ length: diasNoMes }, (_, i) => i + 1),
  ]

  const aberto = diaAberto ? porDia[diaAberto] : undefined
  const temGasto = maximo > 0

  return (
    <div>
      <p className="muted" style={{ marginTop: -8, marginBottom: 18, fontSize: 14 }}>
        {filtroEfetivo === 'Todas' ? 'Todas as categorias' : filtroEfetivo}
        {temGasto ? ` · ${m(total)}` : ''}
      </p>

      {categoriasComGasto.length > 0 ? (
        <div className="chips">
          {['Todas', ...categoriasComGasto].map((c) => (
            <button
              key={c}
              className={`chip ${c === filtroEfetivo ? 'on' : ''}`}
              onClick={() => {
                setFiltro(c)
                setDiaAberto(null)
              }}
            >
              {c}
            </button>
          ))}
        </div>
      ) : null}

      <div className="heat-head">
        {DIAS_SEMANA.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>

      <div className="heat-grid">
        {celulas.map((dia, posicao) => {
          if (!dia) return <span key={`v${posicao}`} />
          const info = porDia[dia]
          // Raiz quadrada: sem ela um unico dia caro deixa todos os outros no
          // mesmo amarelo apagado.
          const t = info && maximo > 0 ? Math.sqrt(info.total / maximo) : 0
          const estilo: CSSProperties & Record<string, string | number> = { '--d': posicao }
          if (info) {
            estilo.background = corDaRampa(t)
            estilo.color = t >= 0.5 ? '#fff' : '#3a2503'
          }
          return (
            <button
              key={dia}
              className={`heat-cell ${diaDeHoje === dia ? 'today' : ''} ${diaAberto === dia ? 'sel' : ''}`}
              style={estilo}
              onClick={() => setDiaAberto(diaAberto === dia ? null : dia)}
              aria-label={info ? `Dia ${dia}, ${m(info.total)}` : `Dia ${dia}, sem gastos`}
            >
              {dia}
              {info && !ocultar ? <small className="num">{compacto(info.total)}</small> : null}
            </button>
          )
        })}
      </div>

      <div className="heat-legend">
        <span>Menos</span>
        <i />
        <span>Mais</span>
      </div>

      {!temGasto ? (
        <p className="heat-note">
          Nenhum gasto com dia marcado neste mês{filtroEfetivo === 'Todas' ? '' : ` em ${filtroEfetivo}`}.
        </p>
      ) : null}

      {temGasto && !aberto && diaMaisPesado ? (
        <p className="heat-note">
          Dia mais pesado: <b>dia {diaMaisPesado}</b> · <span className="num">{m(maximo)}</span>. Toque num dia para ver os
          gastos.
        </p>
      ) : null}

      {aberto && diaAberto ? (
        <div className="heat-day" key={`${diaAberto}-${filtroEfetivo}`}>
          <div className="heat-day-head">
            <span>
              Dia {diaAberto} de {nomeDoMes(chave)}
            </span>
            <span className="num">{m(aberto.total)}</span>
          </div>
          <div className="list">
            {[...aberto.itens]
              .sort((a, b) => Number(b.valor || 0) - Number(a.valor || 0))
              .map((s) => (
                <button
                  key={s.id}
                  className="row"
                  style={{ gridTemplateColumns: '1fr auto', padding: '10px 0' }}
                  onClick={() =>
                    editar({ tipo: 'saida', id: s.id, nome: s.nome, valor: s.valor, categoria: s.categoria, dia: s.dia })
                  }
                >
                  <span className="row-main">
                    <div className="row-title">{s.nome}</div>
                    <div className="row-sub">{s.categoria || 'Sem categoria'}</div>
                  </span>
                  <span className="row-value num">{m(s.valor)}</span>
                </button>
              ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
