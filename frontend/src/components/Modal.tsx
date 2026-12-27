import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { isComposing } from '../keyboard.ts'

type Props = {
  // 見出しの要素の id
  labelledBy: string
  // 入力中の内容が消えないように、閉じたくないときは false にする
  closeOnBackdrop: boolean
  closeOnEscape?: boolean
  onClose: () => void
  children: ReactNode
}

// 画面の中央に開く小窓。表示している間は開いていて、閉じるときは onClose で取り除いてもらう
function Modal({ labelledBy, closeOnBackdrop, closeOnEscape = true, onClose, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  // showModal で開くと、背景は操作できなくなり、Esc で閉じられる
  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  // 日本語変換中の Enter と Esc は、変換の操作なので、登録も閉じることもしない
  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape' && (isComposing(e) || !closeOnEscape)) e.preventDefault()
    // textarea の Enter は改行になるだけなので、入力欄(input)の Enter だけを止める
    if (e.key === 'Enter' && isComposing(e) && e.target instanceof HTMLInputElement) {
      e.preventDefault()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={labelledBy}
      onClose={onClose}
      onKeyDown={handleKeyDown}
      onClick={(e) => {
        if (e.target === e.currentTarget && closeOnBackdrop) onClose()
      }}
    >
      {children}
    </dialog>
  )
}

export default Modal
