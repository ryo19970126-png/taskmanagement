// API が返すデータの形。バックエンドの ListResponse.java、CardResponse.java と同じ項目にする

export type BoardList = {
  id: string
  boardId: string
  title: string
  position: number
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
