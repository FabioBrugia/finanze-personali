/** Tacche "pulite" da 0 a sopra max (3-5 tacche). */
export function niceTicks(max: number, min = 0): number[] {
  const span = Math.max(max - min, 1)
  const raw = span / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= 5) ?? 10 * mag
  const start = Math.floor(min / step) * step
  const out: number[] = []
  for (let v = start; v < max + step * 0.999; v += step) out.push(Math.round(v * 100) / 100)
  if (out[out.length - 1] < max) out.push(out[out.length - 1] + step)
  return out
}

const fmt = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 })
export function compactEuro(v: number) {
  const a = Math.abs(v)
  if (a >= 10000) return `${fmt.format(v / 1000)}k €`
  return `${new Intl.NumberFormat('it-IT', { useGrouping: 'always', maximumFractionDigits: 0 }).format(v)} €`
}
