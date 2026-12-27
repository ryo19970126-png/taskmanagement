import { useState, type KeyboardEvent } from 'react'
import { isOverdue } from '../date.ts'
import { isComposing } from '../keyboard.ts'
import { PRIORITY_LABELS } from '../priority.ts'
import type { BoardList, Card, CardChanges } from '../types.ts'
import Modal from './Modal.tsx'
import Toast from './Toast.tsx'

type Props = {
  card: Card
  lists: BoardList[]
  onMove: (listId: string) => void
  // 保存に成功したら true を返す
  onUpdate: (changes: CardChanges) => Promise<boolean>
  onClose: () => void
  error: { message: string } | null
  onErrorDone: () => void
}

// 選んだ値をすぐに表示して保存する。保存が終わったら(失敗しても)、保存済みの値の表示に戻る
function useSavingValue<T>(saved: T, save: (value: T) => Promise<boolean>) {
  const [pending, setPending] = useState<{ value: T } | null>(null)
  const shown = pending ? pending.value : saved

  function change(value: T) {
    if (value === shown) return
    const next = { value }
    setPending(next)
    // 後から選び直していたら、そちらの表示を残す
    save(value).then(() => setPending((current) => (current === next ? null : current)))
  }

  return [shown, change] as const
}

// カードの詳細。項目ごとに編集して保存する
function CardDetailModal({
  card,
  lists,
  onMove,
  onUpdate,
  onClose,
  error,
  onErrorDone,
}: Props) {
  const [title, changeTitle] = useSavingValue(card.title, (value) => onUpdate({ title: value }))
  const [dueDate, changeDueDate] = useSavingValue(card.dueDate, (value) => onUpdate({ dueDate: value }))
  const [priority, changePriority] = useSavingValue(card.priority, (value) =>
    onUpdate({ priority: value }),
  )
  const [editingTitle, setEditingTitle] = useState(false)
  // 期限日の年を入力している途中の値
  const [typingDate, setTypingDate] = useState<string | null>(null)
  // 説明の編集中の内容。null なら編集していない
  const [draft, setDraft] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const unsaved = draft !== null && draft !== (card.description ?? '')

  function handleTitleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (isComposing(e) || (e.key !== 'Enter' && e.key !== 'Escape')) return
    e.preventDefault()
    if (e.key === 'Escape') e.currentTarget.value = title
    // 保存はフォーカスが外れたときにまとめて行う
    e.currentTarget.blur()
  }

  function commitTitle(value: string) {
    setEditingTitle(false)
    // 空欄なら、元のタイトルのままにする
    if (value.trim()) changeTitle(value.trim())
  }

  function handleDateChange(value: string) {
    // 年を打っている途中は "0002-12-31" のようになる。また年の欄は6桁まで打てる。
    // 4桁の年(1000〜9999)になっていないものは保存しない
    if (value && !/^[1-9]\d{3}-/.test(value)) {
      setTypingDate(value)
      return
    }
    setTypingDate(null)
    changeDueDate(value || null)
  }

  async function saveDescription() {
    if (draft === null || sending) return
    setSending(true)
    // 失敗したときは、入力した内容を残す
    if (await onUpdate({ description: draft || null })) setDraft(null)
    setSending(false)
  }

  return (
    <Modal
      labelledBy="card-detail-heading"
      closeOnBackdrop={!unsaved}
      closeOnEscape={!unsaved}
      onClose={onClose}
    >
      <div className="modal-body">
        <div className="modal-header">
          <h2 id="card-detail-heading" className="detail-title">
            {editingTitle ? (
              <input
                aria-label="タイトル"
                autoFocus
                maxLength={255}
                defaultValue={title}
                onKeyDown={handleTitleKeyDown}
                onBlur={(e) => commitTitle(e.target.value)}
              />
            ) : (
              <button type="button" className="editable" onClick={() => setEditingTitle(true)}>
                {title}
              </button>
            )}
          </h2>
          <button type="button" className="button-plain" aria-label="閉じる" onClick={onClose}>
            ✕
          </button>
        </div>

        <section className="field">
          <h3>説明</h3>
          {draft === null ? (
            <button
              type="button"
              className="editable description"
              onClick={() => setDraft(card.description ?? '')}
            >
              {card.description ?? '説明を追加'}
            </button>
          ) : (
            <>
              <textarea
                aria-label="説明"
                autoFocus
                rows={6}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Escape' || isComposing(e)) return
                  e.preventDefault()
                  setDraft(null)
                }}
              />
              <div className="modal-actions">
                <button type="button" className="button-plain" onClick={() => setDraft(null)}>
                  キャンセル
                </button>
                <button
                  type="button"
                  className="button-primary"
                  disabled={sending}
                  onClick={saveDescription}
                >
                  保存
                </button>
              </div>
            </>
          )}
        </section>

        <label>
          期限日
          <input
            type="date"
            className={dueDate && isOverdue(dueDate) ? 'overdue' : undefined}
            value={typingDate ?? dueDate ?? ''}
            onChange={(e) => handleDateChange(e.target.value)}
            onBlur={() => setTypingDate(null)}
          />
        </label>
        <label>
          優先度
          <select
            value={priority ?? ''}
            onChange={(e) => changePriority((e.target.value || null) as Card['priority'])}
          >
            <option value="">なし</option>
            {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          所属リスト
          <select value={card.listId} onChange={(e) => onMove(e.target.value)}>
            {lists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Toast error={error} onDone={onErrorDone} />
    </Modal>
  )
}

export default CardDetailModal
