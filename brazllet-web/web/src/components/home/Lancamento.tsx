// Uma linha de lancamento (saida ou entrada), usada na Home e em Variaveis.

import { iconeDaCategoria } from '../../lib/categorias'
import { useMoney } from '../../lib/useMoney'
import { useFinance } from '../../state/finance'
import { useLaunch } from '../../state/launch'
import { formatarDiaMes } from '../../utils/dates'
import Icon from '../ui/Icon'

export type LinhaLancamento = {
  tipo: 'saida' | 'entrada'
  id: string
  nome: string
  valor: number
  categoria?: string
  dia?: number
}

export default function Lancamento({ item }: { item: LinhaLancamento }) {
  const { chave } = useFinance()
  const { m } = useMoney()
  const { editar } = useLaunch()
  const entrada = item.tipo === 'entrada'

  return (
    <button className="row" onClick={() => editar(item)}>
      <span className={`row-ico ${entrada ? 'in' : 'out'}`}>
        <Icon name={entrada ? 'trending' : iconeDaCategoria(item.categoria || item.nome)} size={19} />
      </span>
      <span className="row-main">
        <div className="row-title">{item.nome}</div>
        <div className="row-sub">
          {entrada ? 'Entrada' : item.categoria || 'Sem categoria'} · {formatarDiaMes(item.dia, chave)}
        </div>
      </span>
      <span className={`row-value num ${entrada ? 'pos' : ''}`}>
        {entrada ? '+ ' : ''}
        {m(item.valor)}
      </span>
    </button>
  )
}
