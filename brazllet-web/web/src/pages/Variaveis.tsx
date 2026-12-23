import { useMemo, useState } from 'react'

import Lancamento, { type LinhaLancamento } from '../components/home/Lancamento'
import MonthBar from '../components/home/MonthBar'
import Icon from '../components/ui/Icon'
import { useMoney } from '../lib/useMoney'
import { useStats } from '../state/stats'

export default function Variaveis() {
  const { m } = useMoney()
  const { saidas, entradas } = useStats()
  const [aba, setAba] = useState<'saidas' | 'entradas'>('saidas')
  const [busca, setBusca] = useState('')
  const [categoria, setCategoria] = useState('Todas')

  const categorias = useMemo(() => {
    const visto = new Set<string>()
    saidas.forEach((s) => visto.add(s.categoria || 'Sem categoria'))
    return ['Todas', ...visto]
  }, [saidas])

  const categoriaEfetiva = categorias.includes(categoria) ? categoria : 'Todas'

  const linhas: LinhaLancamento[] = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    const base: LinhaLancamento[] =
      aba === 'saidas'
        ? saidas.map((s) => ({ tipo: 'saida', id: s.id, nome: s.nome, valor: s.valor, categoria: s.categoria, dia: s.dia }))
        : entradas.map((e) => ({ tipo: 'entrada', id: e.id, nome: e.nome, valor: e.valor, dia: e.dia }))

    return base
      .map((item, posicao) => ({ item, posicao }))
      .filter(({ item }) => {
        if (termo && !`${item.nome} ${item.categoria || ''}`.toLowerCase().includes(termo)) return false
        if (aba === 'saidas' && categoriaEfetiva !== 'Todas' && (item.categoria || 'Sem categoria') !== categoriaEfetiva) {
          return false
        }
        return true
      })
      .sort((a, b) => (b.item.dia || 0) - (a.item.dia || 0) || b.posicao - a.posicao)
      .map(({ item }) => item)
  }, [aba, saidas, entradas, busca, categoriaEfetiva])

  const total = linhas.reduce((t, item) => t + Number(item.valor || 0), 0)

  return (
    <>
      <div className="reveal">
        <MonthBar />

        <div className="seg" style={{ marginTop: 32 }}>
          <button className={aba === 'saidas' ? 'on' : ''} onClick={() => setAba('saidas')}>
            Saídas
          </button>
          <button className={aba === 'entradas' ? 'on' : ''} onClick={() => setAba('entradas')}>
            Entradas
          </button>
        </div>

        <div className="total-line">
          <span className="eyebrow">{aba === 'saidas' ? 'Total de saídas' : 'Total de entradas'}</span>
        </div>
        <div className={`big-total num ${aba === 'entradas' ? 'pos' : ''}`}>{m(total)}</div>
      </div>

      <section className="section reveal" style={{ '--i': 1, marginTop: 30 } as React.CSSProperties}>
        <label className="search">
          <Icon name="search" size={19} />
          <input
            placeholder="Buscar neste mês"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Buscar"
          />
        </label>

        {aba === 'saidas' && categorias.length > 2 ? (
          <div className="chips">
            {categorias.map((c) => (
              <button key={c} className={`chip ${c === categoriaEfetiva ? 'on' : ''}`} onClick={() => setCategoria(c)}>
                {c}
              </button>
            ))}
          </div>
        ) : null}

        {linhas.length === 0 ? (
          <p className="empty">{busca ? 'Nada encontrado.' : 'Nada lançado neste mês. Toque em + para começar.'}</p>
        ) : (
          <div className="list">
            {linhas.map((item) => (
              <Lancamento key={`${item.tipo}-${item.id}`} item={item} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
