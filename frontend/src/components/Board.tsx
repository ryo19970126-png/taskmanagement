import { useState } from 'react'
import {
  closestCenter,
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { cardsInList, placeCard } from '../cardOrder.ts'
import type { BoardList, Card, NewCard } from '../types.ts'
import CardBody from './CardBody.tsx'
import ListColumn from './ListColumn.tsx'

// リストを横に並べ、各列にそのリストのカードを渡す
type Props = {
  lists: BoardList[]
  cards: Card[]
  onAddCard: (listId: string, card: NewCard) => Promise<boolean>
  onOpenCard: (cardId: string) => void
  onDeleteCard: (cardId: string) => void
  onMoveCard: (cardId: string, listId: string, index: number) => void
}

type Drag = {
  cardId: string
  // ドラッグ中だけの並び。離したときに、この表示どおりに確定する
  cards: Card[]
  // 今、重なっているリスト。どの列にも重なっていなければ null
  overListId: string | null
}

function Board({ lists, cards, onAddCard, onOpenCard, onDeleteCard, onMoveCard }: Props) {
  const [drag, setDrag] = useState<Drag | null>(null)
  const shown = drag?.cards ?? cards
  const dragged = drag && shown.find((card) => card.id === drag.cardId)

  const sensors = useSensors(
    // 5px 以上動かしたらドラッグ。それ未満はクリックになる
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // 指では長押しでドラッグ。すぐに動かしたときは、画面のスクロールになる
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  )

  const isList = (id: unknown) => lists.some((list) => list.id === id)

  // id がリストならそのもの、カードならそのカードがあるリストの id
  function listOf(id: unknown) {
    return isList(id) ? String(id) : shown.find((card) => card.id === id)?.listId
  }

  // マウスや指がある列を選び、その中で一番近いカードを移動先にする。列の外なら移動先はない
  const detectCollision: CollisionDetection = (args) => {
    const pointer = args.pointerCoordinates
    // キーボードで動かしているときは、位置の情報がない
    if (!pointer) return closestCorners(args)
    const column = pointerWithin(args).find((hit) => isList(hit.id))
    if (!column) return []
    const inColumn = args.droppableContainers.filter(
      (container) => !isList(container.id) && listOf(container.id) === column.id,
    )
    if (inColumn.length === 0) return [column]
    const { x, y } = pointer
    return closestCenter({
      ...args,
      droppableContainers: inColumn,
      collisionRect: { top: y, bottom: y, left: x, right: x, width: 0, height: 0 },
    })
  }

  // 別のリストに重なったら、そのリストの重なった位置にカードを差し込んで見せる。
  // 同じリスト内の入れ替えは、離すまで dnd-kit が見た目をずらして表示する
  function handleDragOver({ active, over }: DragOverEvent) {
    const overListId = over ? (listOf(over.id) ?? null) : null
    setDrag((current) => {
      if (!current) return current
      const card = current.cards.find((c) => c.id === active.id)
      if (!over || !overListId || !card || card.listId === overListId) {
        return { ...current, overListId }
      }
      const target = cardsInList(current.cards, overListId)
      const overIndex = target.findIndex((c) => c.id === over.id)
      // 重なったカードの下半分にいれば、その後ろに入れる
      const rect = active.rect.current.translated
      const below = rect !== null && rect.top > over.rect.top + over.rect.height / 2
      const index = overIndex < 0 ? target.length : overIndex + (below ? 1 : 0)
      return { ...current, overListId, cards: placeCard(current.cards, card.id, overListId, index) }
    })
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setDrag(null)
    const original = cards.find((card) => card.id === active.id)
    const card = shown.find((c) => c.id === active.id)
    // 列の外で離したら、元の並びのまま
    if (!over || !original || !card) return
    const listId = listOf(over.id)
    if (!listId) return
    const target = cardsInList(shown, listId)
    let index = target.findIndex((c) => c.id === over.id)
    // 列そのものに重なっているときは、表示している位置のまま
    if (index < 0) index = card.listId === listId ? target.findIndex((c) => c.id === card.id) : target.length
    const originalIndex = cardsInList(cards, original.listId).findIndex((c) => c.id === card.id)
    if (listId !== original.listId || index !== originalIndex) onMoveCard(card.id, listId, index)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={detectCollision}
      onDragStart={({ active }) =>
        setDrag({ cardId: String(active.id), cards, overListId: listOf(active.id) ?? null })
      }
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setDrag(null)}
    >
      <main className="board">
        {lists.map((list) => (
          <ListColumn
            key={list.id}
            list={list}
            cards={cardsInList(shown, list.id)}
            isTarget={drag?.overListId === list.id}
            onAddCard={onAddCard}
            onOpenCard={onOpenCard}
            onDeleteCard={onDeleteCard}
          />
        ))}
      </main>
      <DragOverlay>
        {dragged ? (
          <div className="card overlay">
            <CardBody card={dragged} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

export default Board
