// Icone de cada categoria, escolhido pelo nome.
//
// As categorias sao livres (cada pessoa cria as suas), entao nao ha lista fixa:
// o nome e comparado com palavras-chave, sem acento e sem maiusculas.

import type { IconName } from '../components/ui/Icon'

const ICONES: [string[], IconName][] = [
  [['mercado', 'supermercado', 'feira', 'hortifruti', 'sacolao'], 'cart'],
  [['cafe', 'cafeteria'], 'coffee'],
  [['comida', 'restaurante', 'lanche', 'ifood', 'delivery', 'padaria', 'refeicao', 'almoco', 'jantar', 'bar'], 'utensils'],
  [['uber', '99', 'taxi', 'carro', 'combustivel', 'gasolina', 'posto', 'estacionamento', 'pedagio'], 'car'],
  [['transporte', 'onibus', 'metro', 'passagem', 'bilhete'], 'bus'],
  [['saude', 'farmacia', 'remedio', 'medic', 'hospital', 'dentista', 'consulta', 'exame'], 'pulse'],
  [['jogo', 'game', 'playstation', 'xbox', 'steam'], 'gamepad'],
  [['lazer', 'cinema', 'streaming', 'netflix', 'spotify', 'show', 'festa', 'diversao'], 'film'],
  [['casa', 'moradia', 'aluguel', 'condominio', 'reforma', 'mobilia', 'iptu'], 'home'],
  [['luz', 'energia', 'agua', 'gas', 'conta de'], 'bolt'],
  [['internet', 'telefone', 'celular', 'plano', 'tim', 'claro', 'vivo'], 'wifi'],
  [['educacao', 'curso', 'escola', 'faculdade', 'livro', 'estudo', 'mensalidade'], 'school'],
  [['roupa', 'vestuario', 'calcado', 'moda', 'sapato', 'tenis'], 'shirt'],
  [['viagem', 'passeio', 'hotel', 'ferias'], 'plane'],
  [['pet', 'animal', 'racao', 'veterin'], 'paw'],
  [['assinatura', 'mensal'], 'repeat'],
  [['academia', 'esporte', 'fitness', 'treino'], 'dumbbell'],
  [['presente', 'doacao'], 'gift'],
  [['beleza', 'cabelo', 'salao', 'barbearia', 'estetica', 'unha'], 'scissors'],
  [['investimento', 'poupanca', 'reserva', 'cofrinho'], 'trending'],
  [['imposto', 'taxa', 'tarifa', 'juros', 'banco', 'multa'], 'receipt'],
  [['trabalho', 'negocio', 'empresa', 'profissional'], 'briefcase'],
  [['cartao', 'fatura'], 'card'],
  [['extra', 'outros', 'diversos', 'variados'], 'dots'],
]

export function iconeDaCategoria(categoria: string): IconName {
  const alvo = String(categoria || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

  for (const [palavras, icone] of ICONES) {
    if (palavras.some((palavra) => alvo.includes(palavra))) return icone
  }
  return 'tag'
}

/** Cores das fatias: tons sobrios que combinam com o verde e o dourado da marca. */
export const CORES_FATIAS = [
  '#1F8A4F',
  '#C9A13B',
  '#3E7CB1',
  '#C2645A',
  '#7C5BA6',
  '#2F9C95',
  '#D08A3E',
  '#8A9A5B',
]
