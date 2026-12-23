import { Link } from 'react-router-dom'
import type { CSSProperties } from 'react'

import CategoryRing from '../components/home/CategoryRing'
import Hero from '../components/home/Hero'
import HeatCalendar from '../components/home/HeatCalendar'
import Lancamento, { type LinhaLancamento } from '../components/home/Lancamento'
import MonthBar from '../components/home/MonthBar'
import { useStats } from '../state/stats'

const ordem = (i: number) => ({ '--i': i }) as CSSProperties

export default function Home() {
  const { saidas, entradas } = useStats()

  // Os mais recentes primeiro: pelo dia e, no mesmo dia, pelo que foi lancado depois.
  const recentes: LinhaLancamento[] = [
    ...saidas.map((s) => ({ tipo: 'saida' as const, id: s.id, nome: s.nome, valor: s.valor, categoria: s.categoria, dia: s.dia })),
    ...entradas.map((e) => ({ tipo: 'entrada' as const, id: e.id, nome: e.nome, valor: e.valor, dia: e.dia })),
  ]
    .map((item, posicao) => ({ item, posicao }))
    .sort((a, b) => (b.item.dia || 0) - (a.item.dia || 0) || b.posicao - a.posicao)
    .slice(0, 6)
    .map(({ item }) => item)

  return (
    <>
      <div className="reveal" style={ordem(0)}>
        <MonthBar />
        <Hero />
      </div>

      <section className="section reveal" style={ordem(1)}>
        <div className="section-head">
          <h2 className="section-title">Para onde foi</h2>
        </div>
        <CategoryRing />
      </section>

      <section className="section reveal" style={ordem(2)}>
        <div className="section-head">
          <h2 className="section-title">Calendário de gastos</h2>
        </div>
        <HeatCalendar />
      </section>

      <section className="section reveal" style={ordem(3)}>
        <div className="section-head">
          <h2 className="section-title">Movimentações</h2>
          <Link to="/variaveis" className="link-btn" style={{ textDecoration: 'none' }}>
            Ver tudo
          </Link>
        </div>
        {recentes.length === 0 ? (
          <p className="empty">Nada lançado neste mês. Toque em + para começar.</p>
        ) : (
          <div className="list">
            {recentes.map((item) => (
              <Lancamento key={`${item.tipo}-${item.id}`} item={item} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
