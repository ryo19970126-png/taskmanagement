// バックエンドの API を呼ぶ関数
import type { BoardList, Card, CardUpdate, NewCard } from './types.ts'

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

export async function updateCard(id: string, card: CardUpdate): Promise<Card> {
  const response = await fetch(`/api/cards/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(card),
  })
  if (!response.ok) {
    throw new Error(`カードの保存に失敗しました (${response.status})`)
  }
  return response.json()
}

export async function moveCard(id: string, listId: string, position: number): Promise<Card> {
  const response = await fetch(`/api/cards/${id}/move`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ listId, position }),
  })
  if (!response.ok) {
    throw new Error(`カードの移動に失敗しました (${response.status})`)
  }
  return response.json()
}

// 成功の返事(204)は中身が空なので、response.json() で読まない
export async function deleteCard(id: string): Promise<void> {
  const response = await fetch(`/api/cards/${id}`, { method: 'DELETE' })
  if (!response.ok) {
    throw new Error(`カードの削除に失敗しました (${response.status})`)
  }
}

export function fetchLists() {
  return getJson<BoardList[]>('/api/lists')
}

export function fetchCards() {
  return getJson<Card[]>('/api/cards')
}
