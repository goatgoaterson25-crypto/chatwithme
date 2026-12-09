import { useEffect, useState } from 'react'

export const SITE = 'https://chatwithme-app.pages.dev'
export const RESERVED = ['me', 'chat', 'join', 'privacy', 'terms', 'install', 'login', 'signup', 'api', 'admin', 'help', 'support', 'settings', 'app', 'u', 'add', 'people', 'broadcasts', 'chats', 'profile', 'assets']
const COLORS = ['#3B2F8F', '#1F5F5B', '#8A3A52', '#7A5A12', '#2F4F8F', '#5A2F8F']
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : '')
export const colorFor = (s: string) => COLORS[[...(s || '?')].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]
export const initials = (n: string) => (n || '?').trim().split(/\s+/).slice(0, 2).map((w) => (w[0] || '').toUpperCase()).join('')
export const fmt = (iso: string) => {
  const d = new Date(iso), n = new Date()
  if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  if ((+n - +d) / 864e5 < 6) return d.toLocaleDateString([], { weekday: 'short' })
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}
export const uid = () => (typeof crypto !== 'undefined' && (crypto as any).randomUUID ? (crypto as any).randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2))
export const nav = (p: string) => { history.pushState(null, '', p); dispatchEvent(new Event('navchange')) }
export const parseHandle = (s: string) =>
  s.trim().replace(/^https?:\/\/[^/]+\/?/i, '').replace(/^@/, '').replace(/^join\//, '').split(/[/?#]/)[0].toLowerCase()

export function usePath() {
  const [p, setP] = useState(location.pathname)
  useEffect(() => {
    const f = () => setP(location.pathname)
    addEventListener('popstate', f)
    addEventListener('navchange', f)
    return () => { removeEventListener('popstate', f); removeEventListener('navchange', f) }
  }, [])
  return p
}

export async function copyText(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true } catch (e) {}
  try {
    const ta = document.createElement('textarea')
    ta.value = t
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.focus()
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch (e) { return false }
}

export async function shrink(file: File, max: number, square: boolean): Promise<Blob> {
  const url = URL.createObjectURL(file)
  const img: HTMLImageElement = await new Promise((res, rej) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = rej
    i.src = url
  })
  let w = img.naturalWidth, h = img.naturalHeight
  let sx = 0, sy = 0, sw = w, sh = h
  if (square) { const m = Math.min(w, h); sx = (w - m) / 2; sy = (h - m) / 2; sw = m; sh = m; w = m; h = m }
  const k = Math.min(1, max / Math.max(w, h))
  const cw = Math.round(w * k), ch = Math.round(h * k)
  const cv = document.createElement('canvas')
  cv.width = cw
  cv.height = ch
  cv.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch)
  URL.revokeObjectURL(url)
  return await new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('photo'))), 'image/jpeg', 0.78))
}

const P: any = {
  back: 'M15 5l-7 7 7 7',
  chat: 'M4 5h16v11H9l-5 4z',
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 20c0-4 4-6 8-6s8 2 8 6',
  send: 'M12 19V5M5 12l7-7 7 7',
  lock: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3',
  photo: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 10a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM4 18l5-5 4 4 3-3 4 4',
  people: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c0-3 3-5 6-5s6 2 6 5M17 10a2.5 2.5 0 1 0 0-5M15 14c3 0 6 1.5 6 5',
  cast: 'M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM7.5 7.5a6 6 0 0 0 0 9M16.5 7.5a6 6 0 0 1 0 9M4.5 4.5a10 10 0 0 0 0 15M19.5 4.5a10 10 0 0 1 0 15',
}
export const I = ({ d, s = 24 }: any) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[d]} /></svg>
)
export const Av = ({ name, size = 52, url }: any) =>
  url ? (
    <div aria-hidden="true" style={{width:'100%',height:'100%',borderRadius:'50%',backgroundImage:'url('+url+')',backgroundSize:'cover',backgroundPosition:'center'}} />
  ) : (
    <span className="av" style={{ width: size, height: size, borderRadius: size / 2, background: colorFor(name), fontSize: size * 0.36 }}>{initials(name)}</span>
  )
export const Splash = () => <div className="splash"><span className="logo">chatwithme</span></div>

export function Card({ p }: any) {
  return (
    <div className="center" style={{ marginTop: 8 }}>
      <Av name={p.display_name} size={104} url={p.avatar_url} />
      <h1 style={{ fontSize: 28, marginTop: 8 }}>{p.display_name}</h1>
      <span className="mut">@{p.handle}</span>
      {p.role === 'creator' && <span className="tag">{p.creator_type ? p.creator_type + ' ' : ''}Creator</span>}
      {p.bio && <p className="mut" style={{ maxWidth: 300 }}>{p.bio}</p>}
    </div>
  )
}
