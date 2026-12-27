import { useEffect, useRef, useState } from 'react'
import { formatFullDate, isOverdue, toDateString, toLocalDate } from '../date.ts'

type Props = {
  // "2026-12-31" の形。未設定なら null
  value: string | null
  onChange: (value: string | null) => void
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

// 期限日の欄。押すとカレンダーが開く。
// ブラウザ標準のカレンダーは見出しの表示(和暦など)を変えられないので、自作している
function DateField({ value, onChange }: Props) {
  // 開いているカレンダーの月(その月の1日)。閉じていれば null
  const [month, setMonth] = useState<Date | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const focusRef = useRef<HTMLButtonElement>(null)
  const open = month !== null

  const today = toDateString(new Date())
  const selected = value ?? today

  // 開いたら、選んでいる日(なければ今日)にカーソルを置く。外を押したら閉じる
  useEffect(() => {
    if (!open) return
    focusRef.current?.focus()
    // 押し始め(pointerdown)で閉じると、中身の位置がずれて別の場所を押したことになるので、click で閉じる
    function handleClick(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setMonth(null)
    }
    document.addEventListener('click', handleClick, true)
    return () => document.removeEventListener('click', handleClick, true)
  }, [open])

  function toggle() {
    if (open) {
      setMonth(null)
      return
    }
    const date = toLocalDate(selected)
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1))
  }

  function close() {
    setMonth(null)
    triggerRef.current?.focus()
  }

  function choose(next: string | null) {
    onChange(next)
    close()
  }

  return (
    <div
      ref={rootRef}
      className="date-field"
      onKeyDown={(e) => {
        // Esc はカレンダーだけを閉じて、モーダルは閉じない
        if (e.key !== 'Escape' || !open) return
        e.preventDefault()
        close()
      }}
    >
      <span className="date-label">期限日</span>
      <button
        ref={triggerRef}
        type="button"
        className={value && isOverdue(value) ? 'date-trigger overdue' : 'date-trigger'}
        aria-label={`期限日: ${value ? formatFullDate(value) : '未設定'}`}
        aria-expanded={open}
        onClick={toggle}
      >
        {value ? formatFullDate(value) : '日付を選ぶ'} 📅
      </button>
      {month && (
        <Calendar
          month={month}
          value={value}
          today={today}
          focusDate={selected}
          focusRef={focusRef}
          onMonthChange={setMonth}
          onChoose={choose}
        />
      )}
    </div>
  )
}

type CalendarProps = {
  month: Date
  value: string | null
  today: string
  focusDate: string
  focusRef: React.Ref<HTMLButtonElement>
  onMonthChange: (month: Date) => void
  onChoose: (value: string | null) => void
}

function Calendar({
  month,
  value,
  today,
  focusDate,
  focusRef,
  onMonthChange,
  onChoose,
}: CalendarProps) {
  const year = month.getFullYear()
  const index = month.getMonth()
  const dayCount = new Date(year, index + 1, 0).getDate()
  const move = (months: number) => onMonthChange(new Date(year, index + months, 1))

  return (
    <div className="calendar" role="group" aria-label="カレンダー">
      <div className="calendar-header">
        <span aria-live="polite">
          {year}年{index + 1}月
        </span>
        <button type="button" aria-label="前の年" onClick={() => move(-12)}>
          «
        </button>
        <button type="button" aria-label="前の月" onClick={() => move(-1)}>
          ‹
        </button>
        <button type="button" aria-label="次の月" onClick={() => move(1)}>
          ›
        </button>
        <button type="button" aria-label="次の年" onClick={() => move(12)}>
          »
        </button>
      </div>
      <div className="calendar-grid">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} className="calendar-weekday">
            {weekday}
          </span>
        ))}
        {Array.from({ length: dayCount }, (_, i) => {
          const date = toDateString(new Date(year, index, i + 1))
          return (
            <button
              key={date}
              ref={date === focusDate ? focusRef : undefined}
              type="button"
              className={date === today ? 'calendar-day today' : 'calendar-day'}
              // 1日は、その曜日の列から始める
              style={i === 0 ? { gridColumnStart: month.getDay() + 1 } : undefined}
              aria-label={formatFullDate(date)}
              aria-pressed={date === value}
              onClick={() => onChoose(date)}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
      <div className="calendar-footer">
        <button type="button" onClick={() => onChoose(null)}>
          削除
        </button>
        <button type="button" onClick={() => onChoose(today)}>
          今日
        </button>
      </div>
    </div>
  )
}

export default DateField
