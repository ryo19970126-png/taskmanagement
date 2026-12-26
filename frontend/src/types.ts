// API が返すデータの形。バックエンドの ListResponse.java、CardResponse.java と同じ項目にする

export type BoardList = {
  id: string
  boardId: string
  title: string
  position: number
}

// カードを作るときに送る形。CardCreateRequest.java と同じ項目にする(listId は別に渡す)
export type NewCard = {
  title: string
  description: string | null
  dueDate: string | null
  priority: Card['priority']
}

export type Card = {
  id: string
  listId: string
  title: string
  description: string | null
  dueDate: string | null // 例: "2026-12-31"
  priority: 'high' | 'medium' | 'low' | null
  position: number
}
