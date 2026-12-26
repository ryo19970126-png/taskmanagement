import { useState, type KeyboardEvent } from 'react'

type Props = {
  // 登録に成功したら true を返す
  onAdd: (title: string) => Promise<boolean>
}

// リストの末尾の「+ カードを追加」と、その入力欄
function AddCardForm({ onAdd }: Props) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [sending, setSending] = useState(false)

  function close() {
    setOpen(false)
    setTitle('')
  }

  async function submit() {
    // 空欄は送らない。送信中にもう一度押しても、二重に登録しない
    if (sending || !title.trim()) return
    setSending(true)
    // 失敗したときは、入力した内容を残す
    if (await onAdd(title)) close()
    setSending(false)
  }

  function handleKeyDown(e: KeyboardEvent) {
    // 日本語変換中の Enter と Esc は、変換の操作なので何もしない。
    // Safari は確定の Enter で isComposing が false になるため、keyCode も見る
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
    if (e.key === 'Escape') close()
  }

  if (!open) {
    return (
      <button type="button" className="add-card-button" onClick={() => setOpen(true)}>
        + カードを追加
      </button>
    )
  }

  return (
    <div className="add-card-form">
      <textarea
        autoFocus
        rows={2}
        maxLength={255}
        placeholder="カードのタイトルを入力..."
        aria-label="カードのタイトル"
        value={title}
        readOnly={sending}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <div className="add-card-actions">
        <button type="button" className="add-card-ok" disabled={sending} onClick={submit}>
          追加
        </button>
        <button type="button" className="add-card-cancel" aria-label="取り消し" disabled={sending} onClick={close}>
          ✕
        </button>
      </div>
    </div>
  )
}

export default AddCardForm
