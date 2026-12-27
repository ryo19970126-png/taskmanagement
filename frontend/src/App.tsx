import { useCallback, useEffect, useRef, useState } from 'react'
import { createCard, fetchCards, fetchLists, updateCard } from './api.ts'
import Board from './components/Board.tsx'
import CardDetailModal from './components/CardDetailModal.tsx'
import Toast from './components/Toast.tsx'
import type { BoardList, Card, CardChanges, NewCard } from './types.ts'

// 画面の中身。データを取得して、ボードを表示する
function App() {
  // 画面が覚えておく値。lists が null の間は、まだ取得中
  const [lists, setLists] = useState<BoardList[] | null>(null)
  const [cards, setCards] = useState<Card[]>([])
  const [failed, setFailed] = useState(false)
  // 詳細を開いているカード。開いていなければ null
  const [openCardId, setOpenCardId] = useState<string | null>(null)
  const [error, setError] = useState<{ message: string } | null>(null)
  const clearError = useCallback(() => setError(null), [])
  // cards と同じ中身。順番を待っていた保存が、その時点の最新の内容を読めるようにする
  const cardsRef = useRef<Card[]>([])
  // 最後に頼んだ保存。次の保存は、これが終わってから始める
  const lastSave = useRef<Promise<unknown>>(Promise.resolve())

  const changeCards = useCallback((change: (current: Card[]) => Card[]) => {
    cardsRef.current = change(cardsRef.current)
    setCards(cardsRef.current)
  }, [])

  // 保存は1件ずつ順番に送る。同時に送ると、古い内容で上書きすることがある
  function saveCard(id: string, changes: CardChanges) {
    const save = lastSave.current.then(async () => {
      const card = cardsRef.current.find((c) => c.id === id)
      if (!card) return false
      const { title, description, dueDate, priority } = card
      try {
        const saved = await updateCard(id, { title, description, dueDate, priority, ...changes })
        changeCards((current) => current.map((c) => (c.id === id ? saved : c)))
        return true
      } catch (error) {
        console.error(error)
        setError({ message: 'カードを保存できませんでした' })
        return false
      }
    })
    lastSave.current = save
    return save
  }

  // 失敗したら false を返す(メッセージはモーダルが出す)
  async function addCard(listId: string, newCard: NewCard) {
    try {
      const card = await createCard(listId, newCard)
      // 返ってきたカードを足して、再読み込みせずに表示する
      changeCards((current) => [...current, card])
      return true
    } catch (error) {
      console.error(error)
      return false
    }
  }

  // 最後の [] は「画面が最初に表示されたときだけ実行する」という指定
  useEffect(() => {
    Promise.all([fetchLists(), fetchCards()])
      .then(([newLists, newCards]) => {
        setLists(newLists)
        changeCards(() => newCards)
      })
      .catch((error) => {
        console.error(error)
        setFailed(true)
      })
  }, [changeCards])

  const openCard = cards.find((card) => card.id === openCardId)

  return (
    <>
      <h1>TaskBoard</h1>
      {failed ? (
        <p>データを取得できませんでした。バックエンドが起動しているか確認してください</p>
      ) : lists === null ? (
        <p>読み込み中...</p>
      ) : lists.length === 0 ? (
        <p>リストを追加してプロジェクトを始めましょう</p>
      ) : (
        <Board lists={lists} cards={cards} onAddCard={addCard} onOpenCard={setOpenCardId} />
      )}
      {openCard ? (
        <CardDetailModal
          key={openCard.id}
          card={openCard}
          onUpdate={(changes) => saveCard(openCard.id, changes)}
          onClose={() => setOpenCardId(null)}
          error={error}
          onErrorDone={clearError}
        />
      ) : (
        // モーダルを閉じた後に保存の失敗が分かったときは、画面に出す
        <Toast error={error} onDone={clearError} />
      )}
    </>
  )
}

export default App
