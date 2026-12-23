import { useFinance } from '../state/finance'

const formato = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const formatoNumero = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Formata dinheiro respeitando "ocultar valores". */
export function useMoney() {
  const { ocultar } = useFinance()

  const m = (valor: number) => (ocultar ? 'R$ ••••' : formato.format(Number(valor || 0)))

  /** Partes para o valor grande: sinal, inteiro e centavos. */
  const partes = (valor: number) => {
    if (ocultar) return { sinal: '', inteiro: '••••', centavos: '' }
    const n = Number(valor || 0)
    const [inteiro, centavos] = formatoNumero.format(Math.abs(n)).split(',')
    return { sinal: n < 0 ? '−' : '', inteiro, centavos: `,${centavos}` }
  }

  return { m, partes, ocultar }
}
