import { useEffect, useState } from 'react'
import { fetchCards, fetchLists } from './api.ts'
import type { BoardList, Card } from './types.ts'

// 画面の中身。リストごとに、カードのタイトルを箇条書きで表示する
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
        <p>リストがありません</p>
      ) : (
        lists.map((list) => (
          <section key={list.id}>
            <h2>{list.title}</h2>
            <ul>
              {cards
                .filter((card) => card.listId === list.id)
                .map((card) => (
                  <li key={card.id}>{card.title}</li>
                ))}
            </ul>
          </section>
        ))
      )}
    </>
  )
}

export default App
