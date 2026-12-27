import { formatDate, isOverdue } from '../date.ts'
import { PRIORITY_LABELS } from '../priority.ts'
import type { Card } from '../types.ts'

// カードの中身。一覧のカードと、ドラッグ中にマウスに付いて動くカードで使う
function CardBody({ card }: { card: Card }) {
  return (
    <>
      <div>{card.title}</div>
      {(card.priority || card.dueDate) && (
        <div className="card-meta">
          {card.priority && (
            <span className={`priority priority-${card.priority}`}>
              優先度 {PRIORITY_LABELS[card.priority]}
            </span>
          )}
          {card.dueDate && (
            <span className={isOverdue(card.dueDate) ? 'due overdue' : 'due'}>
              📅 {formatDate(card.dueDate)}
            </span>
          )}
        </div>
      )}
    </>
  )
}

export default CardBody
