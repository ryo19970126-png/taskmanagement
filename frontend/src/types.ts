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

// カードを直すときに送る形。CardUpdateRequest.java と同じ項目にする
export type CardUpdate = Pick<Card, 'title' | 'description' | 'dueDate' | 'priority'>

// 画面で直した項目だけを持つ形。送る前に、今のカードの内容と合わせる
export type CardChanges = Partial<CardUpdate>

export type Card = {
  id: string
  listId: string
  title: string
  description: string | null
  dueDate: string | null // 例: "2026-12-31"
  priority: 'high' | 'medium' | 'low' | null
  position: number
}
