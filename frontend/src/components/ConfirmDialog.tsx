import { useState } from 'react'
import Modal from './Modal.tsx'

type Props = {
  // 何を消すのかが分かるように出す名前
  target: string
  // 削除する。終わる(失敗しても)まで待ってから、ダイアログを閉じる
  onConfirm: () => Promise<void>
  onClose: () => void
}

// 削除の前の確認
function ConfirmDialog({ target, onConfirm, onClose }: Props) {
  const [sending, setSending] = useState(false)

  async function handleConfirm() {
    setSending(true)
    await onConfirm()
    onClose()
  }

  return (
    <Modal
      labelledBy="confirm-heading"
      closeOnBackdrop={!sending}
      closeOnEscape={!sending}
      onClose={onClose}
    >
      <div className="modal-body">
        <h2 id="confirm-heading">本当に削除しますか？</h2>
        <p className="confirm-target">{target}</p>
        <div className="modal-actions">
          {/* 最初のボタンにカーソルが置かれるので、Enter を続けて押しても消えないように先に置く */}
          <button type="button" className="button-plain" disabled={sending} onClick={onClose}>
            キャンセル
          </button>
          <button type="button" className="button-danger" disabled={sending} onClick={handleConfirm}>
            削除する
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default ConfirmDialog
