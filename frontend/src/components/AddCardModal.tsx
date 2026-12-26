import { useEffect, useRef, useState, type KeyboardEvent, type SubmitEvent } from 'react'
import { PRIORITY_LABELS } from '../priority.ts'
import type { Card, NewCard } from '../types.ts'

type Props = {
  listTitle: string
  // 登録に成功したら true を返す
  onAdd: (card: NewCard) => Promise<boolean>
}

// リストの末尾の「+ カードを追加」ボタン。押すと入力のモーダルを開く
function AddCardModal({ listTitle, onAdd }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button type="button" className="add-card-button" onClick={() => setOpen(true)}>
        + カードを追加
      </button>
      {/* 閉じるたびに取り除くので、次に開いたときは空欄から始まる */}
      {open && <Dialog listTitle={listTitle} onAdd={onAdd} onClose={() => setOpen(false)} />}
    </>
  )
}

function Dialog({ listTitle, onAdd, onClose }: Props & { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [priority, setPriority] = useState('')
  const [sending, setSending] = useState(false)
  // 保存に失敗したときに出すメッセージ
  const [error, setError] = useState<{ message: string } | null>(null)

  // showModal で開くと、背景は操作できなくなり、Esc で閉じられる
  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    // showModal は最初のボタン(✕)にカーソルを置くので、開いた後でタイトル欄に移す
    titleRef.current?.focus()
  }, [])

  // 3秒たったら消す。続けて失敗したら、そこから数え直す
  useEffect(() => {
    if (!error) return
    const timer = setTimeout(() => setError(null), 3000)
    return () => clearTimeout(timer)
  }, [error])

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault()
    // タイトルが空なら送らない。送信中にもう一度押しても、二重に登録しない
    if (sending || !title.trim()) return
    setSending(true)
    const added = await onAdd({
      title,
      description: description || null,
      dueDate: dueDate || null,
      priority: (priority || null) as Card['priority'],
    })
    if (added) {
      onClose()
      return
    }
    // 失敗したときは、入力した内容を残す
    setError({ message: 'カードを追加できませんでした' })
    setSending(false)
  }

  // 日本語変換中の Enter と Esc は、変換の操作なので、登録も閉じることもしない。
  // Safari は確定の Enter で isComposing が false になるため、keyCode も見る
  function handleKeyDown(e: KeyboardEvent) {
    const composing = e.nativeEvent.isComposing || e.keyCode === 229
    if (!composing) return
    // textarea の Enter は改行になるだけなので、入力欄(input)の Enter だけを止める
    if (e.key === 'Escape' || (e.key === 'Enter' && e.target instanceof HTMLInputElement)) {
      e.preventDefault()
    }
  }

  // 背景を押したときは、何も入力していない場合だけ閉じる(入力が消えないように)
  const empty = !title && !description && !dueDate && !priority

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby="add-card-heading"
      onClose={onClose}
      onKeyDown={handleKeyDown}
      onClick={(e) => {
        if (e.target === e.currentTarget && empty && !sending) onClose()
      }}
    >
      <form onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2 id="add-card-heading">「{listTitle}」にカードを追加</h2>
          <button type="button" className="button-plain" aria-label="閉じる" onClick={onClose}>
            ✕
          </button>
        </div>
        <label>
          タイトル(必須)
          <input ref={titleRef} maxLength={255} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          説明
          <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label>
          期限日
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </label>
        <label>
          優先度
          <select value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="">なし</option>
            {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="modal-actions">
          <button type="button" className="button-plain" onClick={onClose}>
            キャンセル
          </button>
          <button type="submit" className="button-primary" disabled={sending || !title.trim()}>
            追加
          </button>
        </div>
      </form>
      {error && (
        <div className="toast" role="alert">
          {error.message}
        </div>
      )}
    </dialog>
  )
}

export default AddCardModal
