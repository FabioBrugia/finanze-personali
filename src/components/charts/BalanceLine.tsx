import { useState, type PointerEvent } from 'react'
import { formatEuro } from '../../lib/format'
import type { BalancePoint } from '../../lib/analytics'
import { Tooltip, type TipState } from './Tooltip'
import { useWidth } from './useWidth'
import { compactEuro, niceTicks } from './scale'

const H = 180
const M = { top: 14, right: 12, bottom: 26, left: 52 }

const dayLabel = (iso: string, opts: Intl.DateTimeFormatOptions) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('it-IT', opts)
}

/** Saldo totale nel tempo: linea 2px con area al 10%, mirino che aggancia il giorno più vicino. */
export default function BalanceLine({ data }: { data: BalancePoint[] }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  if (data.length < 2) return null
  const vals = data.map((d) => d.balance)
  const lo = Math.min(0, ...vals)
  const ticks = niceTicks(Math.max(...vals), lo)
  const t0 = ticks[0]
  const t1 = ticks[ticks.length - 1]
  const iw = width - M.left - M.right
  const ih = H - M.top - M.bottom
  const x = (i: number) => M.left + (i / (data.length - 1)) * iw
  const y = (v: number) => M.top + ih - ((v - t0) / (t1 - t0)) * ih
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.balance).toFixed(1)}`).join('')
  const area = `${line}L${x(data.length - 1)},${y(Math.max(t0, 0))}L${x(0)},${y(Math.max(t0, 0))}Z`
  const last = data[data.length - 1]
  // 4 etichette di data distribuite
  const xTicks = [0, 1, 2, 3].map((k) => Math.round((k / 3) * (data.length - 1)))

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.round(((e.clientX - r.left - M.left) / iw) * (data.length - 1))
    setHover(Math.min(data.length - 1, Math.max(0, i)))
  }
  const tip: TipState | null =
    hover === null
      ? null
      : {
          x: x(hover),
          y: M.top,
          title: dayLabel(data[hover].date, { weekday: 'short', day: 'numeric', month: 'long' }),
          rows: [{ label: 'Saldo', value: formatEuro(data[hover].balance), color: 'var(--series-in)' }],
        }

  return (
    <div className="viz" ref={ref}>
      <div className="viz-plot">
        <svg
          width={width}
          height={H}
          role="img"
          aria-label={`Saldo totale negli ultimi ${data.length} giorni, oggi ${formatEuro(last.balance)}`}
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setHover(null)}
          style={{ touchAction: 'pan-y' }}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line className={t === 0 ? 'axis' : 'grid'} x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} />
              <text className="tick" x={M.left - 6} y={y(t)} dy="0.32em" textAnchor="end">
                {compactEuro(t)}
              </text>
            </g>
          ))}
          {xTicks.map((i, k) => (
            <text key={i} className="tick" x={x(i)} y={H - 8} textAnchor={k === 0 ? 'start' : k === 3 ? 'end' : 'middle'}>
              {dayLabel(data[i].date, { day: 'numeric', month: 'short' })}
            </text>
          ))}
          <path className="area-in" d={area} />
          <path className="line-in" d={line} />
          {hover !== null && <line className="crosshair" x1={x(hover)} x2={x(hover)} y1={M.top} y2={M.top + ih} />}
          <circle className="dot-in" cx={x(hover ?? data.length - 1)} cy={y(data[hover ?? data.length - 1].balance)} r={4.5} />
        </svg>
        <Tooltip tip={tip} width={width} />
      </div>
    </div>
  )
}
