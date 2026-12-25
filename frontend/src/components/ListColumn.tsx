import type { BoardList, Card } from '../types.ts'
import CardItem from './CardItem.tsx'

// 1つの列。リスト名と、そのリストのカードを表示する
function ListColumn({ list, cards }: { list: BoardList; cards: Card[] }) {
  return (
    <section className="list">
      <h2>{list.title}</h2>
      <ul>
        {cards.map((card) => (
          <CardItem key={card.id} card={card} />
        ))}
      </ul>
    </section>
  )
}

export default ListColumn
