import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'icons')
mkdirSync(outDir, { recursive: true })

const crcTable = new Uint32Array(256)
for (let n = 0; n < 256; n += 1) {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  crcTable[n] = c >>> 0
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii')
  const body = Buffer.concat([typeBuffer, data])
  const out = Buffer.alloc(4 + body.length + 4)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), 4 + body.length)
  return out
}

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const stride = size * 4
  const raw = Buffer.alloc((stride + 1) * size)
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0
    Buffer.from(rgba.buffer, y * stride, stride).copy(raw, y * (stride + 1) + 1)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function inRoundedRect(u, v, x0, y0, x1, y1, radius) {
  const cx = Math.min(x1 - radius, Math.max(x0 + radius, u))
  const cy = Math.min(y1 - radius, Math.max(y0 + radius, v))
  const dx = u - cx
  const dy = v - cy
  return dx * dx + dy * dy <= radius * radius
}

const bookmark = [
  [0.3, 0.19],
  [0.7, 0.19],
  [0.7, 0.83],
  [0.5, 0.68],
  [0.3, 0.83],
]

function inPolygon(u, v, polygon) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    if (yi > v !== yj > v && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

function mix(a, b, t) {
  return a + (b - a) * t
}

function makeIcon(size) {
  const scale = 4
  const big = size * scale
  const pixels = new Uint8Array(big * big * 4)

  for (let y = 0; y < big; y += 1) {
    for (let x = 0; x < big; x += 1) {
      const u = (x + 0.5) / big
      const v = (y + 0.5) / big
      const i = (y * big + x) * 4
      if (!inRoundedRect(u, v, 0.03, 0.03, 0.97, 0.97, 0.22)) continue

      let r = mix(14, 5, v)
      let g = mix(28, 8, v)
      let b = mix(48, 14, v)
      let a = 255

      if (inPolygon(u, v, bookmark)) {
        r = mix(103, 64, v)
        g = mix(232, 200, v)
        b = mix(249, 255, v)
      } else if (!inRoundedRect(u, v, 0.08, 0.08, 0.92, 0.92, 0.17)) {
        r = 34
        g = 211
        b = 238
        a = 210
      }

      pixels[i] = Math.round(r)
      pixels[i + 1] = Math.round(g)
      pixels[i + 2] = Math.round(b)
      pixels[i + 3] = a
    }
  }

  const out = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0
      let g = 0
      let b = 0
      let a = 0
      for (let sy = 0; sy < scale; sy += 1) {
        for (let sx = 0; sx < scale; sx += 1) {
          const i = ((y * scale + sy) * big + (x * scale + sx)) * 4
          const alpha = pixels[i + 3] / 255
          r += pixels[i] * alpha
          g += pixels[i + 1] * alpha
          b += pixels[i + 2] * alpha
          a += pixels[i + 3]
        }
      }
      const samples = scale * scale
      const total = a / 255
      const j = (y * size + x) * 4
      out[j] = total ? Math.round(r / total) : 0
      out[j + 1] = total ? Math.round(g / total) : 0
      out[j + 2] = total ? Math.round(b / total) : 0
      out[j + 3] = Math.round(a / samples)
    }
  }

  return out
}

for (const size of [16, 32, 48, 128]) {
  writeFileSync(join(outDir, `icon-${size}.png`), encodePng(size, makeIcon(size)))
  console.log(`icon-${size}.png`)
}
