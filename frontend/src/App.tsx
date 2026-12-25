import { useEffect, useState } from 'react'
import { fetchCards, fetchLists } from './api.ts'
import Board from './components/Board.tsx'
import type { BoardList, Card } from './types.ts'

// 画面の中身。データを取得して、ボードを表示する
function App() {
  // 画面が覚えておく値。lists が null の間は、まだ取得中
  const [lists, setLists] = useState<BoardList[] | null>(null)
  const [cards, setCards] = useState<Card[]>([])
  const [failed, setFailed] = useState(false)

  // 最後の [] は「画面が最初に表示されたときだけ実行する」という指定
  useEffect(() => {
    Promise.all([fetchLists(), fetchCards()])
      .then(([newLists, newCards]) => {
        setLists(newLists)
        setCards(newCards)
      })
      .catch((error) => {
        console.error(error)
        setFailed(true)
      })
  }, [])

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
        <Board lists={lists} cards={cards} />
      )}
    </>
  )
}

export default App
