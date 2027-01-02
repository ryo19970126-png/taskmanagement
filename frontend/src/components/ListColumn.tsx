import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { BoardList, Card, NewCard } from '../types.ts'
import AddCardModal from './AddCardModal.tsx'
import CardItem from './CardItem.tsx'

// 1つの列。リスト名と、そのリストのカードを表示する
type Props = {
  list: BoardList
  cards: Card[]
  // ドラッグ中のカードの移動先になっているか
  isTarget: boolean
  onAddCard: (listId: string, card: NewCard) => Promise<boolean>
  onOpenCard: (cardId: string) => void
  onDeleteCard: (cardId: string) => void
}

function ListColumn({ list, cards, isTarget, onAddCard, onOpenCard, onDeleteCard }: Props) {
  // 列全体をドロップ先にする(見出し・下の余白・空のリストでも離せる)
  const { setNodeRef } = useDroppable({ id: list.id })

  return (
    <section ref={setNodeRef} className={isTarget ? 'list target' : 'list'}>
      <h2>{list.title}</h2>
      <SortableContext items={cards} strategy={verticalListSortingStrategy}>
        <ul>
          {cards.map((card) => (
            <CardItem
              key={card.id}
              card={card}
              onOpen={() => onOpenCard(card.id)}
              onDelete={() => onDeleteCard(card.id)}
            />
          ))}
        </ul>
      </SortableContext>
      <AddCardModal listTitle={list.title} onAdd={(card) => onAddCard(list.id, card)} />
    </section>
  )
}

export default ListColumn
