import type { BoardList, Card } from '../types.ts'
import AddCardForm from './AddCardForm.tsx'
import CardItem from './CardItem.tsx'

// 1つの列。リスト名と、そのリストのカードを表示する
type Props = {
  list: BoardList
  cards: Card[]
  onAddCard: (listId: string, title: string) => Promise<boolean>
}

function ListColumn({ list, cards, onAddCard }: Props) {
  return (
    <section className="list">
      <h2>{list.title}</h2>
      <ul>
        {cards.map((card) => (
          <CardItem key={card.id} card={card} />
        ))}
      </ul>
      <AddCardForm onAdd={(title) => onAddCard(list.id, title)} />
    </section>
  )
}

export default ListColumn
