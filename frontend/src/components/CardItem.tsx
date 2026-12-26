import { formatDate, isOverdue } from '../date.ts'
import { PRIORITY_LABELS } from '../priority.ts'
import type { Card } from '../types.ts'

// 1枚のカード
function CardItem({ card }: { card: Card }) {
  return (
    <li className="card">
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
    </li>
  )
}

export default CardItem
