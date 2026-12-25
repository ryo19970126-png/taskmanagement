// バックエンドの API を呼ぶ関数
import type { BoardList, Card } from './types.ts'

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path)
  // fetch は 404 や 500 でもエラーにならないので、自分で確かめる
  if (!response.ok) {
    throw new Error(`${path} の取得に失敗しました (${response.status})`)
  }
  return response.json()
}

export function fetchLists() {
  return getJson<BoardList[]>('/api/lists')
}

export function fetchCards() {
  return getJson<Card[]>('/api/cards')
}
