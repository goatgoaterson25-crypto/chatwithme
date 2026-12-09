import { useRef, useState } from 'react'

const BG = [
  'linear-gradient(180deg,#0f0f0f,#1a0b2e,#2d1b4e)',
  'linear-gradient(180deg,#0a2e3e,#0e5a6d,#06b6d4)',
  'linear-gradient(180deg,#1a0f1e,#7c2d12,#ec4899)',
  'linear-gradient(180deg,#2e0a1e,#7a0a3a,#ec4899)',
]
const NAMES = ['Galaxy', 'Ocean Dream', 'Sunset City', 'Pink Heart']

export function ChatBg({ chatId, children }: any) {
  const key = 'cwm_bg_' + chatId
  const [bg, setBgState] = useState<number>(() => {
    const n = Number(localStorage.getItem(key))
    return n >= 0 && n < BG.length ? n : 0
  })
  const start = useRef<any>(null)
  const setBg = (n: number) => {
    const v = Math.max(0, Math.min(BG.length - 1, n))
    setBgState(v)
    try { localStorage.setItem(key, String(v)) } catch (e) {}
  }
  return (
    <div
      className="chatbg"
      onTouchStart={(e) => {
        const t = e.touches[0]
        start.current = { x: t.clientX, y: t.clientY }
      }}
      onTouchEnd={(e) => {
        const s = start.current
        start.current = null
        if (!s) return
        const t = e.changedTouches[0]
        const dx = t.clientX - s.x
        const dy = t.clientY - s.y
        if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) setBg(dx < 0 ? bg + 1 : bg - 1)
      }}
    >
      {BG.map((g, i) => <div key={i} className="bgl" style={{ background: g, opacity: i === bg ? 1 : 0 }} />)}
      <div className="bgdots">
        {BG.map((_, i) => (
          <button key={i} type="button" className={'bgdot' + (i === bg ? ' on' : '')} aria-label={NAMES[i] + ' background'} onClick={() => setBg(i)}><span /></button>
        ))}
      </div>
      <div className="chatfg">{children}</div>
    </div>
  )
}
