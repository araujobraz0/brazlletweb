import { meses } from '../utils/dates'

export function novoId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** Competencia de hoje, no formato "2026-Dezembro". */
export function chaveDeHoje(): string {
  const agora = new Date()
  return `${agora.getFullYear()}-${meses[agora.getMonth()]}`
}

export function nomeDoMes(chave: string) {
  return chave.split('-')[1] || ''
}

export function anoDoMes(chave: string) {
  return chave.split('-')[0] || ''
}

export function chaveDeMesAno(ano: number, indiceMes: number) {
  return `${ano}-${meses[indiceMes]}`
}

export function indiceDoMes(chave: string) {
  return Math.max(0, meses.indexOf(nomeDoMes(chave)))
}

export const soma = (itens: { valor: number }[]) =>
  itens.reduce((total, item) => total + Number(item.valor || 0), 0)

export function classes(...partes: (string | false | null | undefined)[]) {
  return partes.filter(Boolean).join(' ')
}
