import { deflateSync } from 'zlib'
import { mkdirSync, writeFileSync } from 'fs'
const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]) }
const rr = (u, v, cx, cy, hw, hh, r) => { const dx = Math.max(Math.abs(u - cx) - (hw - r), 0), dy = Math.max(Math.abs(v - cy) - (hh - r), 0); return dx * dx + dy * dy <= r * r }
function png(n) {
  const raw = Buffer.alloc((n * 4 + 1) * n)
  for (let y = 0; y < n; y++) {
    raw[y * (n * 4 + 1)] = 0
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n, v = (y + 0.5) / n
      let c = [14, 15, 20]
      if (rr(u, v, 0.5, 0.5, 0.36, 0.36, 0.14)) c = [109, 74, 255]
      if (rr(u, v, 0.5, 0.47, 0.2, 0.14, 0.06)) c = [255, 255, 255]
      if (u >= 0.36 && v >= 0.58 && (u - 0.36) / 0.12 + (v - 0.58) / 0.12 <= 1) c = [255, 255, 255]
      const o = y * (n * 4 + 1) + 1 + x * 4
      raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2]; raw[o + 3] = 255
    }
  }
  const h = Buffer.alloc(13); h.writeUInt32BE(n, 0); h.writeUInt32BE(n, 4); h[8] = 8; h[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
mkdirSync('public', { recursive: true })
for (const n of [180, 192, 512]) writeFileSync('public/icon-' + n + '.png', png(n))
