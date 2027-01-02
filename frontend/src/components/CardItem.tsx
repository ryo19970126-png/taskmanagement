import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Card } from '../types.ts'
import CardBody from './CardBody.tsx'

// 一覧の1枚のカード。クリックで詳細を開き、ドラッグで移動する
type Props = {
  card: Card
  onOpen: () => void
  onDelete: () => void
}

function CardItem({ card, onOpen, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
  })

  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}>
      {/* attributes で、ボタンとして扱われ、キーボードで選べるようになる */}
      <div
        className={isDragging ? 'card dragging' : 'card'}
        {...attributes}
        {...listeners}
        onClick={onOpen}
        onKeyDown={(e) => {
          // Enter は詳細を開く。Space はドラッグの開始。ドラッグ中のキーはドラッグの操作
          if (e.key === 'Enter' && !isDragging) {
            // このキー操作が、開いたモーダルのボタンに伝わらないようにする
            e.preventDefault()
            onOpen()
            return
          }
          listeners?.onKeyDown?.(e)
        }}
      >
        <CardBody card={card} />
      </div>
      {/* カードの中に置くと、押したときに詳細が開いたりドラッグが始まったりするので、外に置く */}
      <button
        type="button"
        className="card-delete"
        aria-label={`「${card.title}」を削除`}
        onClick={onDelete}
      >
        ✕
      </button>
    </li>
  )
}

export default CardItem
