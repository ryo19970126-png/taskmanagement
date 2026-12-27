import type { KeyboardEvent } from 'react'

// 日本語変換中かどうか。Safari は確定の Enter で isComposing が false になるため、keyCode も見る
export function isComposing(e: KeyboardEvent) {
  return e.nativeEvent.isComposing || e.keyCode === 229
}
