// カードの並びを扱う関数
import type { Card } from './types.ts'

// 指定したリストのカードを、並び順で返す
export function cardsInList(cards: Card[], listId: string) {
  return cards.filter((card) => card.listId === listId).sort((a, b) => a.position - b.position)
}

// カードを、指定したリストの index 番目(0 始まり)に移した後の一覧を返す。
// 番号の振り直し方は、バックエンドの CardService.move と同じ
export function placeCard(cards: Card[], cardId: string, listId: string, index: number) {
  const moving = cards.find((card) => card.id === cardId)
  if (!moving) return cards
  const others = cards.filter((card) => card.id !== cardId)
  const target = cardsInList(others, listId)
  target.splice(index, 0, { ...moving, listId })
  const renumbered = new Map<string, Card>()
  const renumber = (ordered: Card[]) =>
    ordered.forEach((card, i) => renumbered.set(card.id, { ...card, position: i + 1 }))
  renumber(target)
  if (moving.listId !== listId) renumber(cardsInList(others, moving.listId))
  return cards.map((card) => renumbered.get(card.id) ?? card)
}
