// 期限日("2026-12-31" の形の文字列)を扱う関数

// 時刻を付けると、その端末の地域の 0 時として読める
export function toLocalDate(date: string) {
  return new Date(`${date}T00:00:00`)
}

// Date を "2026-12-31" の形にする(端末の地域の日付)
export function toDateString(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// "2026-12-31" を "2026/12/31" にする
export function formatFullDate(date: string) {
  return date.replaceAll('-', '/')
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
