// バックエンドの API を呼ぶ関数
import type { BoardList, Card, NewCard } from './types.ts'

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path)
  // fetch は 404 や 500 でもエラーにならないので、自分で確かめる
  if (!response.ok) {
    throw new Error(`${path} の取得に失敗しました (${response.status})`)
  }
  return response.json()
}

export async function createCard(listId: string, card: NewCard): Promise<Card> {
  const response = await fetch('/api/cards', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ listId, ...card }),
  })
  if (!response.ok) {
    throw new Error(`カードの追加に失敗しました (${response.status})`)
  }
  return response.json()
}

export function fetchLists() {
  return getJson<BoardList[]>('/api/lists')
}

export function fetchCards() {
  return getJson<Card[]>('/api/cards')
}
