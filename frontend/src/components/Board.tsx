import type { BoardList, Card } from '../types.ts'
import ListColumn from './ListColumn.tsx'

// リストを横に並べ、各列にそのリストのカードを渡す
function Board({ lists, cards }: { lists: BoardList[]; cards: Card[] }) {
  return (
    <main className="board">
      {lists.map((list) => (
        <ListColumn
          key={list.id}
          list={list}
          cards={cards.filter((card) => card.listId === list.id)}
        />
      ))}
    </main>
  )
}

export default Board
