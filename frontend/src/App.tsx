import { useCallback, useEffect, useRef, useState } from 'react'
import { createCard, deleteCard, fetchCards, fetchLists, moveCard, updateCard } from './api.ts'
import { cardsInList, placeCard } from './cardOrder.ts'
import Board from './components/Board.tsx'
import CardDetailModal from './components/CardDetailModal.tsx'
import ConfirmDialog from './components/ConfirmDialog.tsx'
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
  // 削除してよいか確認中のカード。確認していなければ null
  const [deletingCardId, setDeletingCardId] = useState<string | null>(null)
  const [error, setError] = useState<{ message: string } | null>(null)
  const clearError = useCallback(() => setError(null), [])
  // cards と同じ中身。順番を待っていた保存が、その時点の最新の内容を読めるようにする
  const cardsRef = useRef<Card[]>([])
  // 最後に頼んだ保存。次の保存は、これが終わってから始める
  const lastSave = useRef<Promise<unknown>>(Promise.resolve())
  // カードを読み込み直した回数
  const reloads = useRef(0)

  const changeCards = useCallback((change: (current: Card[]) => Card[]) => {
    cardsRef.current = change(cardsRef.current)
    setCards(cardsRef.current)
  }, [])

  // 保存は1件ずつ順番に送る。同時に送ると、古い内容で上書きすることがある
  function enqueue<T>(task: () => Promise<T>) {
    const result = lastSave.current.then(task)
    lastSave.current = result
    return result
  }

  // 全カードを読み込み直す。失敗したら false を返す
  async function reloadCards() {
    try {
      const latest = await fetchCards()
      reloads.current += 1
      changeCards(() => latest)
      return true
    } catch (error) {
      console.error(error)
      return false
    }
  }

  // 失敗したら false を返す(メッセージはモーダルが出す)
  function addCard(listId: string, newCard: NewCard) {
    return enqueue(async () => {
      try {
        const card = await createCard(listId, newCard)
        // 優先度に合った位置に入ると、他のカードの番号もずれるので、読み込み直す
        if (!(await reloadCards())) {
          changeCards((current) =>
            placeCard([...current, card], card.id, card.listId, card.position - 1),
          )
        }
        return true
      } catch (error) {
        console.error(error)
        return false
      }
    })
  }

  function saveCard(id: string, changes: CardChanges) {
    return enqueue(async () => {
      const card = cardsRef.current.find((c) => c.id === id)
      if (!card) return false
      const { title, description, dueDate, priority } = card
      try {
        const saved = await updateCard(id, { title, description, dueDate, priority, ...changes })
        // 所属リストと並び順は、後に頼んだ移動を打ち消さないように、画面の値を残す
        changeCards((current) =>
          current.map((c) =>
            c.id === id ? { ...saved, listId: c.listId, position: c.position } : c,
          ),
        )
        // 優先度が変わると並びも変わる。読み込み直せなくても、保存はできている
        if (saved.priority !== card.priority) await reloadCards()
        return true
      } catch (error) {
        console.error(error)
        setError({ message: 'カードを保存できませんでした' })
        return false
      }
    })
  }

  // 先に画面を動かしてから保存する。index は移動先のリストで何番目か(0 始まり)
  function move(id: string, listId: string, index: number) {
    const before = cardsRef.current.find((c) => c.id === id)
    if (!before) return
    const beforeIndex = cardsInList(cardsRef.current, before.listId).findIndex((c) => c.id === id)
    changeCards((current) => placeCard(current, id, listId, index))
    const reloadsBefore = reloads.current

    enqueue(async () => {
      try {
        await moveCard(id, listId, index + 1)
        // 待っている間に読み込み直していたら、この移動を画面にもう一度反映する
        if (reloads.current !== reloadsBefore) {
          changeCards((current) => placeCard(current, id, listId, index))
        }
      } catch (error) {
        console.error(error)
        setError({ message: 'カードを移動できませんでした' })
        if (!(await reloadCards())) {
          // 取り直せないときは、移動する前の位置に戻す
          changeCards((current) => placeCard(current, id, before.listId, beforeIndex))
        }
      }
    })
  }

  function removeCard(id: string) {
    return enqueue(async () => {
      try {
        await deleteCard(id)
        changeCards((current) => current.filter((c) => c.id !== id))
        // 残りのカードの番号が詰まるので、読み込み直す
        await reloadCards()
      } catch (error) {
        console.error(error)
        setError({ message: 'カードを削除できませんでした' })
        // すでに消えていた場合に、画面からも消えるようにする
        await reloadCards()
      }
    })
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
  const deletingCard = cards.find((card) => card.id === deletingCardId)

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
        <Board
          lists={lists}
          cards={cards}
          onAddCard={addCard}
          onOpenCard={setOpenCardId}
          onDeleteCard={setDeletingCardId}
          onMoveCard={move}
        />
      )}
      {openCard ? (
        <CardDetailModal
          key={openCard.id}
          card={openCard}
          lists={lists ?? []}
          // 選んだリストの末尾へ移動する
          onMove={(listId) => move(openCard.id, listId, cardsInList(cards, listId).length)}
          onUpdate={(changes) => saveCard(openCard.id, changes)}
          onDelete={() => setDeletingCardId(openCard.id)}
          onClose={() => setOpenCardId(null)}
          error={error}
          onErrorDone={clearError}
        />
      ) : (
        // モーダルを閉じた後に保存の失敗が分かったときは、画面に出す
        <Toast error={error} onDone={clearError} />
      )}
      {/* 詳細モーダルの中に入れると、閉じたことがモーダルにも伝わるので、外に置く */}
      {deletingCard && (
        <ConfirmDialog
          target={deletingCard.title}
          onConfirm={() => removeCard(deletingCard.id)}
          onClose={() => setDeletingCardId(null)}
        />
      )}
    </>
  )
}

export default App
