// Lancar, editar e excluir um gasto ou uma entrada. A folha de lancamento vive
// aqui, no topo do app, para qualquer tela poder abri-la.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import Icon from '../components/ui/Icon'
import Sheet from '../components/ui/Sheet'
import { buildMonthDefaults } from '../data/appData'
import { anoDoMes, indiceDoMes, novoId } from '../lib/util'
import type { EntradaItem, SaidaItem } from '../types'
import { digitsToMoneyString } from '../utils/currency'
import { getDiasNoMes } from '../utils/dates'
import { categoriaLembrada, normalizar } from '../utils/fala'
import { useCelebration } from './celebration'
import { useFinance } from './finance'
import { useToast } from './toast'

export type ItemEdicao = {
  tipo: 'saida' | 'entrada'
  id: string
  nome: string
  valor: number
  categoria?: string
  dia?: number
}

type Estado = { aberto: boolean; item?: ItemEdicao; tipo: 'saida' | 'entrada' }

type LaunchValue = {
  novo: (tipo?: 'saida' | 'entrada') => void
  editar: (item: ItemEdicao) => void
}

const LaunchContext = createContext<LaunchValue | null>(null)

export function LaunchProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ aberto: false, tipo: 'saida' })

  const novo = useCallback((tipo: 'saida' | 'entrada' = 'saida') => setEstado({ aberto: true, tipo }), [])
  const editar = useCallback(
    (item: ItemEdicao) => setEstado({ aberto: true, item, tipo: item.tipo }),
    []
  )
  const fechar = useCallback(() => setEstado((e) => ({ ...e, aberto: false })), [])

  const valor = useMemo(() => ({ novo, editar }), [novo, editar])

  return (
    <LaunchContext.Provider value={valor}>
      {children}
      <LaunchSheet estado={estado} onFechar={fechar} />
    </LaunchContext.Provider>
  )
}

export function useLaunch() {
  const contexto = useContext(LaunchContext)
  if (!contexto) throw new Error('useLaunch fora do LaunchProvider')
  return contexto
}

function LaunchSheet({ estado, onFechar }: { estado: Estado; onFechar: () => void }) {
  const { chave, mes, data, atualizar } = useFinance()
  const { celebrar } = useCelebration()
  const { avisar } = useToast()

  const item = estado.item
  const editando = !!item

  const [tipo, setTipo] = useState<'saida' | 'entrada'>(estado.tipo)
  const [digitos, setDigitos] = useState('')
  const [nome, setNome] = useState('')
  const [categoria, setCategoria] = useState('')
  const [categoriaManual, setCategoriaManual] = useState(false)
  const [dia, setDia] = useState(1)
  const [criandoCategoria, setCriandoCategoria] = useState(false)
  const [novaCategoria, setNovaCategoria] = useState('')
  const [erro, setErro] = useState('')

  const hoje = new Date()
  const ano = Number(anoDoMes(chave))
  const indice = indiceDoMes(chave)
  const diasNoMes = getDiasNoMes(ano, indice + 1)
  const mesDeHoje = hoje.getFullYear() === ano && hoje.getMonth() === indice
  const categorias = mes.categoriasSaidas || []

  // Cada abertura comeca do zero (ou com os dados do item que se edita).
  useEffect(() => {
    if (!estado.aberto) return
    setTipo(estado.tipo)
    setDigitos(item ? String(Math.round(item.valor * 100)) : '')
    setNome(item?.nome ?? '')
    setCategoria(item?.categoria ?? '')
    setCategoriaManual(!!item)
    setDia(item?.dia ?? (mesDeHoje ? hoje.getDate() : 1))
    setCriandoCategoria(false)
    setNovaCategoria('')
    setErro('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado.aberto, item?.id])

  // Nome que ja foi lancado antes traz a categoria de volta sozinho.
  useEffect(() => {
    if (!estado.aberto || editando || categoriaManual || tipo !== 'saida') return
    const lembrada = categoriaLembrada(nome, data.global.categoriasAprendidas)
    if (lembrada && categorias.includes(lembrada)) setCategoria(lembrada)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nome])

  const valor = Number(digitos || 0) / 100

  const salvar = () => {
    if (!(valor > 0)) {
      setErro('Informe o valor.')
      return
    }

    const nomeFinal = nome.trim() || (tipo === 'entrada' ? 'Entrada' : categoria || 'Gasto')
    const diaFinal = Math.min(diasNoMes, Math.max(1, Math.round(dia) || 1))
    const categoriaFinal = tipo === 'saida' ? categoria.trim() || 'Sem categoria' : ''

    atualizar((d) => {
      const base = d.bancoDeDados[chave] ?? buildMonthDefaults(chave, d.global)
      let proximo = base

      if (tipo === 'saida') {
        const lista = base.categoriasSaidas || []
        const categoriasSaidas =
          categoriaFinal !== 'Sem categoria' && !lista.includes(categoriaFinal) ? [...lista, categoriaFinal] : lista

        const registro: SaidaItem = {
          id: item?.id ?? novoId(),
          nome: nomeFinal,
          valor,
          categoria: categoriaFinal,
          dia: diaFinal,
        }
        const original = (base.saidas || []).find((s) => s.id === registro.id)
        const saidas = editando
          ? (base.saidas || []).map((s) => (s.id === registro.id ? { ...s, ...registro, fitid: original?.fitid } : s))
          : [...(base.saidas || []), registro]
        proximo = { ...base, saidas, categoriasSaidas }
      } else {
        const registro: EntradaItem = { id: item?.id ?? novoId(), nome: nomeFinal, valor, dia: diaFinal }
        const entradas = editando
          ? (base.entradas || []).map((e) => (e.id === registro.id ? { ...e, ...registro } : e))
          : [...(base.entradas || []), registro]
        proximo = { ...base, entradas }
      }

      // A categoria escolhida vale para os proximos lancamentos com este nome.
      const chaveNome = normalizar(nomeFinal)
      const global =
        tipo === 'saida' && chaveNome && categoriaFinal !== 'Sem categoria'
          ? {
              ...d.global,
              categoriasAprendidas: { ...(d.global.categoriasAprendidas || {}), [chaveNome]: categoriaFinal },
            }
          : d.global

      return { ...d, global, bancoDeDados: { ...d.bancoDeDados, [chave]: proximo } }
    })

    if (!editando) celebrar(tipo === 'entrada' ? 'entrada' : 'saida', valor, nomeFinal)
    else avisar('Alterações salvas')
    onFechar()
  }

  const excluir = () => {
    if (!item) return
    atualizar((d) => {
      const base = d.bancoDeDados[chave]
      if (!base) return d
      const proximo =
        item.tipo === 'saida'
          ? { ...base, saidas: (base.saidas || []).filter((s) => s.id !== item.id) }
          : { ...base, entradas: (base.entradas || []).filter((e) => e.id !== item.id) }
      return { ...d, bancoDeDados: { ...d.bancoDeDados, [chave]: proximo } }
    })
    avisar('Excluído. Use ↶ para desfazer.')
    onFechar()
  }

  const confirmarNovaCategoria = () => {
    const limpa = novaCategoria.trim()
    if (!limpa) {
      setCriandoCategoria(false)
      return
    }
    setCategoria(limpa)
    setCategoriaManual(true)
    setCriandoCategoria(false)
    setNovaCategoria('')
  }

  return (
    <Sheet aberto={estado.aberto} onFechar={onFechar} titulo={editando ? 'Editar lançamento' : 'Novo lançamento'}>
      {!editando ? (
        <div className="seg" role="tablist">
          <button className={tipo === 'saida' ? 'on' : ''} onClick={() => setTipo('saida')}>
            Saída
          </button>
          <button className={tipo === 'entrada' ? 'on' : ''} onClick={() => setTipo('entrada')}>
            Entrada
          </button>
        </div>
      ) : null}

      <input
        className={`money-input num ${tipo === 'entrada' ? 'in' : 'out'}`}
        inputMode="numeric"
        autoFocus
        placeholder="R$ 0,00"
        aria-label="Valor"
        value={digitos ? digitsToMoneyString(digitos) : ''}
        onChange={(e) => setDigitos(e.target.value.replace(/\D/g, '').slice(0, 12))}
      />

      <label className="field" style={{ marginTop: 24 }}>
        <span>Descrição</span>
        <input
          className="input"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder={tipo === 'entrada' ? 'Ex.: Freelance' : 'Ex.: Padaria'}
          maxLength={60}
        />
      </label>

      {tipo === 'saida' ? (
        <div className="field">
          <span>Categoria</span>
          <div className="chips" style={{ margin: '0 -24px', padding: '2px 24px' }}>
            {categorias.map((c) => (
              <button
                key={c}
                className={`chip ${categoria === c ? 'on' : ''}`}
                onClick={() => {
                  setCategoria(c)
                  setCategoriaManual(true)
                }}
              >
                {c}
              </button>
            ))}
            {categoria && !categorias.includes(categoria) ? (
              <button className="chip on">{categoria}</button>
            ) : null}
            <button className="chip" onClick={() => setCriandoCategoria(true)}>
              <Icon name="plus" size={13} style={{ verticalAlign: '-2px' }} /> Nova
            </button>
          </div>
          {criandoCategoria ? (
            <div className="btn-row" style={{ marginTop: 10 }}>
              <input
                className="input"
                autoFocus
                placeholder="Nome da categoria"
                value={novaCategoria}
                onChange={(e) => setNovaCategoria(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && confirmarNovaCategoria()}
                maxLength={30}
              />
              <button className="btn ghost" style={{ flex: 'none' }} onClick={confirmarNovaCategoria}>
                OK
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="field">
        <span>Dia do mês</span>
        <div className="day-pick">
          <input
            className="input"
            style={{ width: 96, textAlign: 'center' }}
            type="number"
            inputMode="numeric"
            min={1}
            max={diasNoMes}
            value={dia}
            onChange={(e) => setDia(Number(e.target.value))}
          />
          {mesDeHoje ? (
            <>
              <button className={`chip ${dia === hoje.getDate() ? 'on' : ''}`} onClick={() => setDia(hoje.getDate())}>
                Hoje
              </button>
              {hoje.getDate() > 1 ? (
                <button
                  className={`chip ${dia === hoje.getDate() - 1 ? 'on' : ''}`}
                  onClick={() => setDia(hoje.getDate() - 1)}
                >
                  Ontem
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      {erro ? <p className="error-text">{erro}</p> : null}

      <div className="btn-row">
        {editando ? (
          <button className="btn danger" onClick={excluir}>
            <Icon name="trash" size={18} /> Excluir
          </button>
        ) : null}
        <button className="btn primary" onClick={salvar}>
          {editando ? 'Salvar' : 'Lançar'}
        </button>
      </div>
    </Sheet>
  )
}
