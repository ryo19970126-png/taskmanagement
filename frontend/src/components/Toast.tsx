import { useEffect } from 'react'

type Props = {
  // 同じ文でも、失敗のたびに新しいオブジェクトを渡す
  error: { message: string } | null
  onDone: () => void
}

// 右下に出るエラーの知らせ。3秒たったら消す。続けて失敗したら、そこから数え直す
function Toast({ error, onDone }: Props) {
  useEffect(() => {
    if (!error) return
    const timer = setTimeout(onDone, 3000)
    return () => clearTimeout(timer)
  }, [error, onDone])

  if (!error) return null
  return (
    <div className="toast" role="alert">
      {error.message}
    </div>
  )
}

export default Toast
