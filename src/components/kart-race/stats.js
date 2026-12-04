export const fmt = (s) =>
  s >= 60 ? `${Math.floor(s / 60)}:${(s % 60).toFixed(3).padStart(6, '0')}` : s.toFixed(3)

export const sum = (a) => a.reduce((x, y) => x + y, 0)

export function median(a) {
  const s = [...a].sort((x, y) => x - y)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Round tick values that enclose [min, max]. */
export function ticks(min, max, count = 5) {
  const raw = (max - min || 1) / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].find((m) => m * mag >= raw) * mag
  const out = []
  for (let i = Math.floor(min / step); i <= Math.ceil(max / step); i++) out.push(i * step)
  return out
}
