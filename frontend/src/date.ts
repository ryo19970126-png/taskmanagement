// 期限日("2026-12-31" の形の文字列)を扱う関数

// 時刻を付けると、その端末の地域の 0 時として読める
function toLocalDate(date: string) {
  return new Date(`${date}T00:00:00`)
}

// "2026-12-31" を "12/31" にする
export function formatDate(date: string) {
  const d = toLocalDate(date)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

// 今日より前なら true。今日が期限のものは false
export function isOverdue(date: string) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return toLocalDate(date) < today
}
