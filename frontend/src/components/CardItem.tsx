import { formatDate, isOverdue } from '../date.ts'
import { PRIORITY_LABELS } from '../priority.ts'
import type { Card } from '../types.ts'

// 1枚のカード
function CardItem({ card, onOpen }: { card: Card; onOpen: () => void }) {
  return (
    <li>
      <div
        className="card"
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          // このキー操作が、開いたモーダルのボタンに伝わらないようにする
          e.preventDefault()
          onOpen()
        }}
      >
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
      </div>
    </li>
  )
}

export default CardItem
