import { useState, type CSSProperties } from 'react'

import MonthBar from '../components/home/MonthBar'
import { useMoney } from '../lib/useMoney'
import { useFinance } from '../state/finance'
import { faturaDoCartao } from '../state/stats'
import { corDoCartao } from '../utils/cardColor'

export default function Cartoes() {
  const { data, chave } = useFinance()
  const { m } = useMoney()
  const cards = data.global.cards || []
  const [escolhido, setEscolhido] = useState<string | null>(null)

  const atual = cards.find((c) => c.id === escolhido) || cards[0]
  const fatura = atual ? faturaDoCartao(atual, chave) : null
  const totalGeral = cards.reduce((t, c) => t + faturaDoCartao(c, chave).total, 0)

  return (
    <>
      <div className="reveal">
        <MonthBar />
        <div className="hero" style={{ marginTop: 32 }}>
          <div className="eyebrow">Faturas do mês</div>
          <div className="big-total num" style={{ marginTop: 4 }}>
            {m(totalGeral)}
          </div>
        </div>
      </div>

      {cards.length === 0 ? (
        <p className="empty reveal" style={{ '--i': 1 } as CSSProperties}>
          Nenhum cartão cadastrado ainda.
        </p>
      ) : (
        <>
          <section className="section reveal" style={{ '--i': 1, marginTop: 36 } as CSSProperties}>
            <div className="cards-rail">
              {cards.map((c) => {
                const cor = corDoCartao(c.id)
                return (
                  <button
                    key={c.id}
                    className={`credit ${atual?.id === c.id ? 'on' : ''}`}
                    style={{ '--base': cor.base, '--luz': cor.luz } as CSSProperties}
                    onClick={() => setEscolhido(c.id)}
                    aria-pressed={atual?.id === c.id}
                  >
                    <div className="credit-top">
                      <span className="chip-gold" />
                      <span className="credit-num">•••• ••••</span>
                    </div>
                    <div>
                      <div className="credit-name">{c.nome}</div>
                      <div className="credit-meta num">
                        <span>{c.limite ? `Limite ${m(c.limite)}` : 'Sem limite definido'}</span>
                        <span>{c.vencimento ? `Vence dia ${c.vencimento}` : ''}</span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>

          {atual && fatura ? (
            <section className="section reveal" style={{ '--i': 2, marginTop: 8 } as CSSProperties}>
              <div className="section-head">
                <h2 className="section-title">{atual.nome}</h2>
                <span className="display num" style={{ fontSize: 24 }}>
                  {m(fatura.total)}
                </span>
              </div>

              {fatura.parcelas.length + fatura.assinaturas.length === 0 ? (
                <p className="empty">Nada na fatura deste mês.</p>
              ) : (
                <div className="list">
                  {fatura.parcelas.map((p) => (
                    <div key={p.id} className="row" style={{ gridTemplateColumns: '1fr auto' }}>
                      <span className="row-main">
                        <div className="row-title">{p.descricao}</div>
                        <div className="row-sub">
                          Parcela {p.parcelaAtual} de {p.totalParcelas}
                        </div>
                      </span>
                      <span className="row-value num">{m(p.valorParcela)}</span>
                    </div>
                  ))}
                  {fatura.assinaturas.map((a) => (
                    <div key={a.id} className="row" style={{ gridTemplateColumns: '1fr auto' }}>
                      <span className="row-main">
                        <div className="row-title">{a.nome}</div>
                        <div className="row-sub">Assinatura</div>
                      </span>
                      <span className="row-value num">{m(a.valor)}</span>
                    </div>
                  ))}
                </div>
              )}

              <p className="faint" style={{ fontSize: 12.5, marginTop: 22 }}>
                Por enquanto, cadastrar e editar cartões e parcelas continua no app antigo. Esta tela mostra tudo que já
                está lançado.
              </p>
            </section>
          ) : null}
        </>
      )}
    </>
  )
}
