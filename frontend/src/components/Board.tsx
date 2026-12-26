import type { BoardList, Card, NewCard } from '../types.ts'
import ListColumn from './ListColumn.tsx'

// リストを横に並べ、各列にそのリストのカードを渡す
type Props = {
  lists: BoardList[]
  cards: Card[]
  onAddCard: (listId: string, card: NewCard) => Promise<boolean>
}

function Board({ lists, cards, onAddCard }: Props) {
  return (
    <main className="board">
      {lists.map((list) => (
        <ListColumn
          key={list.id}
          list={list}
          cards={cards.filter((card) => card.listId === list.id)}
          onAddCard={onAddCard}
        />
      ))}
    </main>
  )
}

export default Board
