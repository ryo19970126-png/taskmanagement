import { formatDate, isOverdue } from '../date.ts'
import type { Card } from '../types.ts'

// 優先度の値(API)と、画面に出す文字
const PRIORITY_LABELS = { high: '高', medium: '中', low: '低' }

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
