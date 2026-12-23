// Os numeros da tela, calculados com as mesmas regras do app antigo.

import { useMemo } from 'react'
import { soma } from '../lib/util'
import type { CardItem } from '../types'
import { competenciaToNumber } from '../utils/competency'
import { fixosDoMes } from '../utils/fixos'
import { useFinance } from './finance'

/** Fatura de um cartao numa competencia: parcelas do mes mais assinaturas. */
export function faturaDoCartao(card: CardItem, chave: string) {
  const parcelas = (card.parcelas || []).filter((p) => p.competencia === chave)
  const assinaturas = fixosDoMes(card.assinaturas || [], undefined, chave)
  return {
    parcelas,
    assinaturas,
    total: soma(parcelas.map((p) => ({ valor: p.valorParcela }))) + soma(assinaturas),
  }
}

export function useStats() {
  const { data, mes, chave } = useFinance()

  return useMemo(() => {
    const global = data.global
    const banco = data.bancoDeDados
    const cards = global.cards || []

    const entradas = mes.entradas || []
    const saidas = mes.saidas || []
    const fixos = fixosDoMes(global.fixosRecorrentes || [], mes.fixoPagos, chave)

    const salario = Number(mes.salario || 0)
    const totalEntradas = soma(entradas)
    const totalSaidas = soma(saidas)
    const totalFixoPago = soma(fixos.filter((f) => f.pago))
    const totalFixoAberto = soma(fixos.filter((f) => !f.pago))
    const totalCartoes = cards.reduce((total, card) => total + faturaDoCartao(card, chave).total, 0)

    // O que vai no cartao sai do bolso igual: sem isso o saldo ficava alto e o
    // aperto so aparecia quando a fatura chegava.
    const entrou = salario + totalEntradas
    const saiu = totalFixoPago + totalSaidas + totalCartoes
    const saldo = entrou - saiu

    // Quanto sobrou (ou faltou) somando todos os meses ate este. Meses futuros
    // ficam de fora, e mes sem nenhum movimento nao entra — senao o salario
    // fixo preenchido nos meses nunca abertos viraria um acumulado inventado.
    const limite = competenciaToNumber(chave)
    const saldoAcumulado = Object.keys(banco)
      .filter((k) => competenciaToNumber(k) <= limite)
      .reduce((total, k) => {
        const m = banco[k]
        if (!m) return total
        const ent = soma(m.entradas || [])
        const sai = soma(m.saidas || [])
        const fixosPagos = soma(
          fixosDoMes(global.fixosRecorrentes || [], m.fixoPagos, k).filter((f) => f.pago)
        )
        const cart = cards.reduce((t, card) => t + faturaDoCartao(card, k).total, 0)
        if (!(ent > 0 || sai > 0 || fixosPagos > 0 || cart > 0)) return total
        return total + Number(m.salario || 0) + ent - sai - fixosPagos - cart
      }, 0)

    const porCategoria: Record<string, number> = {}
    saidas.forEach((s) => {
      const c = s.categoria || 'Sem categoria'
      porCategoria[c] = (porCategoria[c] || 0) + Number(s.valor || 0)
    })

    return {
      salario,
      entradas,
      saidas,
      fixos,
      totalEntradas,
      totalSaidas,
      totalFixoPago,
      totalFixoAberto,
      totalCartoes,
      entrou,
      saiu,
      saldo,
      saldoAcumulado,
      saldoAnterior: saldoAcumulado - saldo,
      porCategoria,
    }
  }, [data, mes, chave])
}
