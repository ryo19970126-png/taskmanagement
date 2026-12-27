import type { BoardList, Card, NewCard } from '../types.ts'
import AddCardModal from './AddCardModal.tsx'
import CardItem from './CardItem.tsx'

// 1つの列。リスト名と、そのリストのカードを表示する
type Props = {
  list: BoardList
  cards: Card[]
  onAddCard: (listId: string, card: NewCard) => Promise<boolean>
  onOpenCard: (cardId: string) => void
}

function ListColumn({ list, cards, onAddCard, onOpenCard }: Props) {
  return (
    <section className="list">
      <h2>{list.title}</h2>
      <ul>
        {cards.map((card) => (
          <CardItem key={card.id} card={card} onOpen={() => onOpenCard(card.id)} />
        ))}
      </ul>
      <AddCardModal listTitle={list.title} onAdd={(card) => onAddCard(list.id, card)} />
    </section>
  )
}

export default ListColumn
