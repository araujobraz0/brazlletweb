// Dono dos dados financeiros.
//
// Le o que ja existe no Supabase (a mesma tabela do app antigo), guarda tudo em
// memoria, grava de volta alguns instantes depois de cada mudanca e mantem o
// historico de desfazer.
//
// Duas travas protegem o que a pessoa ja tem:
//  - nada e gravado antes de ela mudar alguma coisa: abrir o site nunca
//    sobrescreve a nuvem;
//  - um conjunto de dados vazio nunca substitui um que tinha conteudo.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { BACKUP_LAST_KEY, buildMonthDefaults, criarAppDataInicial, normalizarAppData } from '../data/appData'
import { chaveDeHoje } from '../lib/util'
import { supabase } from '../lib/supabase'
import type { AppData, DadosMes } from '../types'
import { addMonthsToCompetencia } from '../utils/competency'
import { pareceVazio } from '../utils/pendencias'
import { useAuth } from './auth'

type Estado = 'carregando' | 'pronto' | 'erro'

type FinanceValue = {
  data: AppData
  estado: Estado
  erroCarga: string
  salvando: boolean
  /** Ha algo na tela que ainda nao chegou ao servidor. */
  pendente: boolean
  atualizar: (fn: (d: AppData) => AppData, opcoes?: { historico?: boolean }) => void
  atualizarMes: (fn: (m: DadosMes) => DadosMes, chaveAlvo?: string) => void
  desfazer: () => void
  refazer: () => void
  podeDesfazer: boolean
  podeRefazer: boolean
  recarregar: () => Promise<void>

  chave: string
  mes: DadosMes
  irParaMes: (chave: string) => void
  mudarMes: (delta: number) => void

  premium: { ativo: boolean; ate: string | null }
  ocultar: boolean
  alternarOcultar: () => void
}

const FinanceContext = createContext<FinanceValue | null>(null)

const LIMITE_HISTORICO = 60

export function FinanceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id ?? null

  const [data, setData] = useState<AppData>(() => criarAppDataInicial())
  const [estado, setEstado] = useState<Estado>('carregando')
  const [erroCarga, setErroCarga] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [pendente, setPendente] = useState(false)
  const [chave, setChave] = useState(chaveDeHoje)
  const [premium, setPremium] = useState<{ ativo: boolean; ate: string | null }>({ ativo: false, ate: null })
  const [, forcar] = useState(0)

  const dataRef = useRef(data)
  const confirmadoRef = useRef<AppData | null>(null)
  const passadoRef = useRef<AppData[]>([])
  const futuroRef = useRef<AppData[]>([])
  const chaveRef = useRef(chave)
  const temporizadorRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const novaTentativaRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sujoRef = useRef(false)
  const salvandoRef = useRef(false)

  chaveRef.current = chave

  // ---------------------------------------------------------------- carga

  const carregar = useCallback(async () => {
    if (!userId) return
    setEstado('carregando')
    setErroCarga('')

    const { data: linha, error } = await supabase
      .from('financial_data')
      .select('data')
      .eq('user_id', userId)
      .maybeSingle()

    if (error) {
      setErroCarga(error.message)
      setEstado('erro')
      return
    }

    const lido = linha?.data ? normalizarAppData(linha.data) : criarAppDataInicial()
    confirmadoRef.current = linha?.data ? lido : null
    dataRef.current = lido
    passadoRef.current = []
    futuroRef.current = []
    sujoRef.current = false
    setData(lido)
    setPendente(false)
    setEstado('pronto')

    const { data: direito } = await supabase
      .from('user_entitlements')
      .select('premium_active, premium_expires_at')
      .eq('user_id', userId)
      .maybeSingle()

    const ate = direito?.premium_expires_at ?? null
    setPremium({
      ativo: !!direito?.premium_active && !!ate && new Date(ate).getTime() > Date.now(),
      ate,
    })
  }, [userId])

  useEffect(() => {
    if (!userId) {
      setEstado('carregando')
      return
    }
    carregar()
  }, [userId, carregar])

  // ------------------------------------------------------------- gravacao

  const criarBackupSeNecessario = useCallback(async (id: string, dados: AppData) => {
    try {
      const ultimo = localStorage.getItem(BACKUP_LAST_KEY)
      const agora = new Date()
      if (ultimo && agora.getTime() - new Date(ultimo).getTime() < 24 * 60 * 60 * 1000) return

      const { error } = await supabase.from('financial_data_backups').insert({ user_id: id, data: dados })
      if (error) return

      localStorage.setItem(BACKUP_LAST_KEY, agora.toISOString())
      const limite = new Date(agora.getTime() - 60 * 24 * 60 * 60 * 1000).toISOString()
      await supabase.from('financial_data_backups').delete().eq('user_id', id).lt('created_at', limite)
    } catch {
      // Backup e extra: se falhar, o salvamento principal nao muda.
    }
  }, [])

  const salvar = useCallback(async () => {
    if (!sujoRef.current || salvandoRef.current) return
    const enviado = dataRef.current

    // Ultima trava antes da nuvem: vazio nunca apaga o que tem conteudo.
    if (pareceVazio(enviado) && !pareceVazio(confirmadoRef.current)) {
      console.error('[sincronizacao] Envio vazio barrado.')
      return
    }

    const { data: sessao } = await supabase.auth.getSession()
    const id = sessao.session?.user.id
    if (!id) return

    salvandoRef.current = true
    setSalvando(true)
    try {
      const { error } = await supabase.from('financial_data').upsert({
        user_id: id,
        data: enviado,
        updated_at: new Date().toISOString(),
      })

      if (error) throw error

      confirmadoRef.current = enviado
      // Se a pessoa mexeu enquanto subia, ainda ha o que enviar.
      const aindaPendente = dataRef.current !== enviado
      sujoRef.current = aindaPendente
      setPendente(aindaPendente)
      if (aindaPendente) agendar(700)
      criarBackupSeNecessario(id, enviado)
    } catch (erro) {
      console.warn('[sincronizacao] Nao consegui salvar agora; tento de novo.', erro)
      if (novaTentativaRef.current) clearTimeout(novaTentativaRef.current)
      novaTentativaRef.current = setTimeout(() => salvar(), 8000)
    } finally {
      salvandoRef.current = false
      setSalvando(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [criarBackupSeNecessario])

  const agendar = useCallback(
    (ms: number) => {
      if (temporizadorRef.current) clearTimeout(temporizadorRef.current)
      temporizadorRef.current = setTimeout(() => salvar(), ms)
    },
    [salvar]
  )

  // Ao sair da aba ou fechar a pagina, sobe na hora o que estiver pendente.
  useEffect(() => {
    const aoEsconder = () => {
      if (document.visibilityState === 'hidden' && sujoRef.current) {
        if (temporizadorRef.current) clearTimeout(temporizadorRef.current)
        salvar()
      }
    }
    document.addEventListener('visibilitychange', aoEsconder)
    window.addEventListener('pagehide', aoEsconder)
    return () => {
      document.removeEventListener('visibilitychange', aoEsconder)
      window.removeEventListener('pagehide', aoEsconder)
    }
  }, [salvar])

  // -------------------------------------------------------------- mudancas

  const aplicar = useCallback(
    (proximo: AppData) => {
      dataRef.current = proximo
      sujoRef.current = true
      setPendente(true)
      setData(proximo)
      forcar((n) => n + 1)
      agendar(700)
    },
    [agendar]
  )

  const atualizar = useCallback<FinanceValue['atualizar']>(
    (fn, opcoes) => {
      const atual = dataRef.current
      const proximo = fn(atual)
      if (proximo === atual) return

      if (opcoes?.historico !== false) {
        passadoRef.current = [...passadoRef.current, atual].slice(-LIMITE_HISTORICO)
        futuroRef.current = []
      }
      aplicar(proximo)
    },
    [aplicar]
  )

  const atualizarMes = useCallback<FinanceValue['atualizarMes']>(
    (fn, chaveAlvo) => {
      atualizar((d) => {
        const k = chaveAlvo ?? chaveRef.current
        const base = d.bancoDeDados[k] ?? buildMonthDefaults(k, d.global)
        return { ...d, bancoDeDados: { ...d.bancoDeDados, [k]: fn(base) } }
      })
    },
    [atualizar]
  )

  const desfazer = useCallback(() => {
    const anterior = passadoRef.current[passadoRef.current.length - 1]
    if (!anterior) return
    passadoRef.current = passadoRef.current.slice(0, -1)
    futuroRef.current = [...futuroRef.current, dataRef.current]
    aplicar(anterior)
  }, [aplicar])

  const refazer = useCallback(() => {
    const proximo = futuroRef.current[futuroRef.current.length - 1]
    if (!proximo) return
    futuroRef.current = futuroRef.current.slice(0, -1)
    passadoRef.current = [...passadoRef.current, dataRef.current]
    aplicar(proximo)
  }, [aplicar])

  const recarregar = useCallback(async () => {
    // Nao troca a tela pela copia do servidor se ainda ha algo por enviar.
    if (sujoRef.current) await salvar()
    if (sujoRef.current) return
    await carregar()
  }, [carregar, salvar])

  // ------------------------------------------------------------ derivados

  const mes = useMemo(
    () => data.bancoDeDados[chave] ?? buildMonthDefaults(chave, data.global),
    [data, chave]
  )

  const irParaMes = useCallback((nova: string) => setChave(nova), [])
  const mudarMes = useCallback((delta: number) => setChave((atual) => addMonthsToCompetencia(atual, delta)), [])

  const alternarOcultar = useCallback(() => {
    atualizar((d) => ({ ...d, global: { ...d.global, hideValues: !d.global.hideValues } }), { historico: false })
  }, [atualizar])

  const valor = useMemo<FinanceValue>(
    () => ({
      data,
      estado,
      erroCarga,
      salvando,
      pendente,
      atualizar,
      atualizarMes,
      desfazer,
      refazer,
      podeDesfazer: passadoRef.current.length > 0,
      podeRefazer: futuroRef.current.length > 0,
      recarregar,
      chave,
      mes,
      irParaMes,
      mudarMes,
      premium,
      ocultar: !!data.global.hideValues,
      alternarOcultar,
    }),
    // passadoRef/futuroRef mudam junto com `data`, que ja esta na lista.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, estado, erroCarga, salvando, pendente, chave, mes, premium, atualizar, atualizarMes, desfazer, refazer, recarregar, irParaMes, mudarMes, alternarOcultar]
  )

  return <FinanceContext.Provider value={valor}>{children}</FinanceContext.Provider>
}

export function useFinance() {
  const contexto = useContext(FinanceContext)
  if (!contexto) throw new Error('useFinance fora do FinanceProvider')
  return contexto
}
