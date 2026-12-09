import { useEffect, useState } from 'react'
import { sb } from './supabase'

const cache = new Map<string, string>()

function useBlobUrl(key: string, load: () => Promise<Blob | null>): string {
  const [src, setSrc] = useState<string>(cache.get(key) || '')
  useEffect(() => {
    let on = true
    const hit = cache.get(key)
    if (hit) { setSrc(hit); return () => { on = false } }
    setSrc('')
    load()
      .then((b) => {
        if (!b) return
        const u = URL.createObjectURL(b)
        cache.set(key, u)
        if (on) setSrc(u)
      })
      .catch(() => {})
    return () => { on = false }
  }, [key])
  return src
}

const bgOf = (u: string, fit: string): any => ({
  backgroundImage: u ? 'url("' + u + '")' : undefined,
  backgroundSize: fit,
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
})

export function SafeImg({ src, size }: any) {
  const b = useBlobUrl('a:' + src, () => fetch(src).then((r) => (r.ok ? r.blob() : null)))
  return (
    <div
      className="av no-leak"
      aria-hidden="true"
      onContextMenu={(e) => e.preventDefault()}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#2A2A35', ...bgOf(b, 'cover') }}
    />
  )
}

export function SafePhoto({ path, side, onLoaded }: any) {
  const [ratio, setRatio] = useState('4 / 3')
  const [open, setOpen] = useState(false)
  const b = useBlobUrl('p:' + path, async () => {
    const { data } = await sb.storage.from('chat-photos').download(path)
    return data || null
  })
  useEffect(() => {
    if (!b) return
    const im = new Image()
    im.onload = () => {
      if (im.naturalWidth && im.naturalHeight) setRatio(im.naturalWidth + ' / ' + im.naturalHeight)
      if (onLoaded) onLoaded()
    }
    im.src = b
  }, [b])
  if (!b) return <div className={'ph ph0 ' + side} />
  return (
    <>
      <div
        className={'ph ph-div no-leak ' + side}
        role="button"
        aria-label="Open photo"
        tabIndex={0}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === 'Enter') setOpen(true) }}
        onContextMenu={(e) => e.preventDefault()}
        style={{ aspectRatio: ratio, ...bgOf(b, 'cover') }}
      />
      {open && (
        <div
          className="lightbox no-leak"
          role="dialog"
          aria-label="Photo"
          onClick={() => setOpen(false)}
          onContextMenu={(e) => e.preventDefault()}
          style={bgOf(b, 'contain')}
        />
      )}
    </>
  )
}
