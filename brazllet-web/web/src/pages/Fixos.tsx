import { useEffect, useState } from 'react'

import MonthBar from '../components/home/MonthBar'
import Icon from '../components/ui/Icon'
import Sheet from '../components/ui/Sheet'
import { iconeDaCategoria } from '../lib/categorias'
import { useMoney } from '../lib/useMoney'
import { anoDoMes, indiceDoMes, novoId } from '../lib/util'
import { useFinance } from '../state/finance'
import { useStats } from '../state/stats'
import { useToast } from '../state/toast'
import type { FixoItem } from '../types'
import { digitsToMoneyString } from '../utils/currency'
import { alternarPago, criarFixo, editarFixo, excluirFixo } from '../utils/fixos'

export default function Fixos() {
  const { chave, atualizar, atualizarMes } = useFinance()
  const { m } = useMoney()
  const { avisar } = useToast()
  const e = useStats()
  const [folha, setFolha] = useState<{ aberto: boolean; item?: FixoItem }>({ aberto: false })

  const total = e.totalFixoPago + e.totalFixoAberto
  const hoje = new Date()
  const mesDeHoje = hoje.getFullYear() === Number(anoDoMes(chave)) && hoje.getMonth() === indiceDoMes(chave)

  const alternar = (id: string) =>
    atualizarMes((mes) => ({ ...mes, fixoPagos: alternarPago(mes.fixoPagos, id, mesDeHoje ? hoje.getDate() : 1) }))

  return (
    <>
      <div className="reveal">
        <MonthBar />
        <div className="hero" style={{ marginTop: 32 }}>
          <div className="eyebrow">Ainda por pagar</div>
          <div className="big-total num" style={{ marginTop: 4 }}>
            {m(e.totalFixoAberto)}
          </div>
          <div className="meter" style={{ marginTop: 18 }}>
            <span style={{ width: `${total > 0 ? (e.totalFixoPago / total) * 100 : 0}%` }} />
          </div>
          <div className="hero-sub" style={{ marginTop: 10 }}>
            <span>
              Pago <b className="num">{m(e.totalFixoPago)}</b>
            </span>
            <span>
              Total <b className="num">{m(total)}</b>
            </span>
          </div>
        </div>
      </div>

      <section className="section reveal" style={{ '--i': 1 } as React.CSSProperties}>
        <div className="section-head">
          <h2 className="section-title">Gastos fixos</h2>
          <button className="link-btn" onClick={() => setFolha({ aberto: true })}>
            + Novo
          </button>
        </div>

        {e.fixos.length === 0 ? (
          <p className="empty">Nenhum gasto fixo neste mês.</p>
        ) : (
          <div className="list">
            {e.fixos.map((f) => (
              <div key={f.id} className={`row ${f.pago ? 'done' : ''}`} style={{ gridTemplateColumns: '42px 1fr auto 34px' }}>
                <button className="row-ico" onClick={() => setFolha({ aberto: true, item: f })} aria-label={`Editar ${f.nome}`}>
                  <Icon name={iconeDaCategoria(f.nome)} size={19} />
                </button>
                <span className="row-main">
                  <div className="row-title">{f.nome}</div>
                  <div className="row-sub">{f.pago ? `Pago dia ${f.pagoNoDia}` : 'Em aberto'}</div>
                </span>
                <span className="row-value num">{m(f.valor)}</span>
                <button className="check" onClick={() => alternar(f.id)} aria-label={f.pago ? 'Desmarcar pagamento' : 'Marcar como pago'}>
                  <Icon name="check" size={16} strokeWidth={2.6} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <FixoSheet
        estado={folha}
        onFechar={() => setFolha((a) => ({ ...a, aberto: false }))}
        aoSalvar={(nome, valor) => {
          const id = folha.item?.id
          atualizar((d) => ({
            ...d,
            global: {
              ...d.global,
              fixosRecorrentes: id
                ? editarFixo(d.global.fixosRecorrentes || [], chave, id, { nome, valor })
                : criarFixo(d.global.fixosRecorrentes || [], chave, { id: novoId(), nome, valor }),
            },
          }))
          avisar(id ? 'Gasto fixo atualizado' : 'Gasto fixo criado')
        }}
        aoExcluir={() => {
          const id = folha.item?.id
          if (!id) return
          atualizar((d) => ({
            ...d,
            global: { ...d.global, fixosRecorrentes: excluirFixo(d.global.fixosRecorrentes || [], chave, id) },
          }))
          avisar('Removido deste mês em diante. Use ↶ para desfazer.')
        }}
      />
    </>
  )
}

function FixoSheet({
  estado,
  onFechar,
  aoSalvar,
  aoExcluir,
}: {
  estado: { aberto: boolean; item?: FixoItem }
  onFechar: () => void
  aoSalvar: (nome: string, valor: number) => void
  aoExcluir: () => void
}) {
  const [nome, setNome] = useState('')
  const [digitos, setDigitos] = useState('')
  const [erro, setErro] = useState('')
  const editando = !!estado.item

  useEffect(() => {
    if (!estado.aberto) return
    setNome(estado.item?.nome ?? '')
    setDigitos(estado.item ? String(Math.round(estado.item.valor * 100)) : '')
    setErro('')
  }, [estado.aberto, estado.item])

  const salvar = () => {
    if (!nome.trim()) return setErro('Dê um nome ao gasto.')
    aoSalvar(nome.trim(), Number(digitos || 0) / 100)
    onFechar()
  }

  return (
    <Sheet aberto={estado.aberto} onFechar={onFechar} titulo={editando ? 'Editar gasto fixo' : 'Novo gasto fixo'}>
      <input
        className="money-input num out"
        inputMode="numeric"
        placeholder="R$ 0,00"
        aria-label="Valor"
        value={digitos ? digitsToMoneyString(digitos) : ''}
        onChange={(e) => setDigitos(e.target.value.replace(/\D/g, '').slice(0, 12))}
      />
      <label className="field" style={{ marginTop: 24 }}>
        <span>Nome</span>
        <input className="input" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Aluguel" maxLength={50} />
      </label>
      <p className="muted" style={{ fontSize: 13, marginBottom: 18 }}>
        {editando
          ? 'A mudança vale deste mês em diante. Os meses anteriores ficam como estavam.'
          : 'O gasto passa a valer deste mês em diante.'}
      </p>
      {erro ? <p className="error-text">{erro}</p> : null}
      <div className="btn-row">
        {editando ? (
          <button
            className="btn danger"
            onClick={() => {
              aoExcluir()
              onFechar()
            }}
          >
            <Icon name="trash" size={18} /> Remover
          </button>
        ) : null}
        <button className="btn primary" onClick={salvar}>
          Salvar
        </button>
      </div>
    </Sheet>
  )
}
