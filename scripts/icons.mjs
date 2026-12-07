import { deflateSync } from 'zlib'
import { mkdirSync, writeFileSync } from 'fs'
const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]) }
const rr = (u, v, cx, cy, hw, hh, r) => { const dx = Math.max(Math.abs(u - cx) - (hw - r), 0), dy = Math.max(Math.abs(v - cy) - (hh - r), 0); return dx * dx + dy * dy <= r * r }
const circ = (u, v, cx, cy, r) => (u - cx) * (u - cx) + (v - cy) * (v - cy) <= r * r
const tri = (px, py, ax, ay, bx, by, cx, cy) => {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by)
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy)
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay)
  const neg = d1 < 0 || d2 < 0 || d3 < 0
  const pos = d1 > 0 || d2 > 0 || d3 > 0
  return !(neg && pos)
}
function mark(u, v) {
  const t = Math.min(1, Math.max(0, v))
  let c = [123 - 49 * t, 92 - 49 * t, 255 - 31 * t]
  if (rr(u, v, 0.5, 0.45, 0.25, 0.18, 0.09) || tri(u, v, 0.30, 0.58, 0.46, 0.58, 0.27, 0.74)) c = [255, 255, 255]
  if (circ(u, v, 0.40, 0.45, 0.032) || circ(u, v, 0.50, 0.45, 0.032) || circ(u, v, 0.60, 0.45, 0.032)) c = [92, 60, 235]
  return c
}
function png(w, h) {
  const raw = Buffer.alloc((w * 4 + 1) * h)
  const off = (w - h) / 2
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0
      for (const [dx, dy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        const c = mark((x + dx - off) / h, (y + dy) / h)
        r += c[0]; g += c[1]; b += c[2]
      }
      const o = y * (w * 4 + 1) + 1 + x * 4
      raw[o] = Math.round(r / 4); raw[o + 1] = Math.round(g / 4); raw[o + 2] = Math.round(b / 4); raw[o + 3] = 255
    }
  }
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
mkdirSync('public', { recursive: true })
for (const n of [180, 192, 512]) writeFileSync('public/icon-' + n + '.png', png(n, n))
writeFileSync('public/og.png', png(1200, 630))
