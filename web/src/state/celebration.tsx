// O efeito de tela cheia ao lancar um gasto ou uma entrada: clarao, ondas,
// confete e um selo com o valor. Dura pouco mais de um segundo.

import { createContext, useCallback, useContext, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import Icon from '../components/ui/Icon'
import { useMoney } from '../lib/useMoney'

type Evento = { id: number; tipo: 'entrada' | 'saida'; valor: number; nome: string }
type CelebrationValue = { celebrar: (tipo: 'entrada' | 'saida', valor: number, nome: string) => void }

const CelebrationContext = createContext<CelebrationValue | null>(null)

const CORES_SAIDA = ['#D3A93C', '#F0CE74', '#E8844A', '#F0685E', '#FFFFFF']
const CORES_ENTRADA = ['#3DBB74', '#8FE8B3', '#D3A93C', '#F0CE74', '#FFFFFF']

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const [evento, setEvento] = useState<Evento | null>(null)

  const celebrar = useCallback<CelebrationValue['celebrar']>((tipo, valor, nome) => {
    if (!(valor > 0)) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const id = Date.now()
    // Um instante de espera: a folha de lancamento ainda esta fechando.
    window.setTimeout(() => {
      setEvento({ id, tipo, valor, nome })
      if ('vibrate' in navigator) navigator.vibrate([16, 36, 24])
      window.setTimeout(() => setEvento((atual) => (atual?.id === id ? null : atual)), 1700)
    }, 160)
  }, [])

  const valor = useMemo(() => ({ celebrar }), [celebrar])

  return (
    <CelebrationContext.Provider value={valor}>
      {children}
      {evento ? <Cena key={evento.id} evento={evento} /> : null}
    </CelebrationContext.Provider>
  )
}

function Cena({ evento }: { evento: Evento }) {
  const { m } = useMoney()
  const entrada = evento.tipo === 'entrada'
  const cores = entrada ? CORES_ENTRADA : CORES_SAIDA
  const principal = entrada ? 'var(--green)' : 'var(--gold-2)'

  // O confete e sorteado uma vez por lancamento.
  const pedacos = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const angulo = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.5
        const distancia = 120 + Math.random() * 190
        return {
          tx: Math.cos(angulo) * distancia,
          ty: Math.sin(angulo) * distancia,
          rot: (Math.random() - 0.5) * 720,
          s: 7 + Math.random() * 8,
          cor: cores[i % cores.length],
          dl: Math.random() * 90,
          redondo: i % 3 === 0,
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  return (
    <div className="celebrate" style={{ '--cel': principal } as CSSProperties} aria-hidden="true">
      <div className="flash" />
      <div className="origin">
        {[0, 1, 2].map((i) => (
          <div key={i} className="wave" style={{ '--w': i } as CSSProperties} />
        ))}
        {pedacos.map((p, i) => (
          <span
            key={i}
            className={p.redondo ? 'bit round' : 'bit'}
            style={
              {
                '--tx': `${p.tx}px`,
                '--ty': `${p.ty}px`,
                '--rot': `${p.rot}deg`,
                '--s': `${p.s}px`,
                '--c': p.cor,
                '--dl': `${p.dl}ms`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className="badge">
        <div className="ico">
          <Icon name={entrada ? 'trending' : 'check'} size={30} strokeWidth={2.2} />
        </div>
        <div className="v num">
          {entrada ? '+' : '−'} {m(evento.valor)}
        </div>
        {evento.nome ? <div className="n">{evento.nome}</div> : null}
      </div>
    </div>
  )
}

export function useCelebration() {
  const contexto = useContext(CelebrationContext)
  if (!contexto) throw new Error('useCelebration fora do CelebrationProvider')
  return contexto
}
