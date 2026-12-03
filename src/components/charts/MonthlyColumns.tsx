import { useState } from 'react'
import { formatEuro } from '../../lib/format'
import type { MonthFlow } from '../../lib/analytics'
import { Tooltip, type TipState } from './Tooltip'
import { useWidth } from './useWidth'
import { niceTicks, compactEuro } from './scale'

const H = 200
const M = { top: 12, right: 8, bottom: 26, left: 44 }

const shortMonth = (m: string) => {
  const [y, mo] = m.split('-').map(Number)
  return new Date(y, mo - 1, 1).toLocaleDateString('it-IT', { month: 'short' }).replace('.', '')
}
const longMonth = (m: string) => {
  const [y, mo] = m.split('-').map(Number)
  const s = new Date(y, mo - 1, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Entrate vs uscite per mese: colonne affiancate, due serie, legenda + tooltip + tabella. */
export default function MonthlyColumns({ data, selected, onSelect }: { data: MonthFlow[]; selected: string; onSelect: (m: string) => void }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [tip, setTip] = useState<TipState | null>(null)
  const [table, setTable] = useState(false)
  const max = Math.max(...data.flatMap((d) => [d.income, d.expense]), 1)
  const ticks = niceTicks(max)
  const top = ticks[ticks.length - 1]
  const iw = width - M.left - M.right
  const ih = H - M.top - M.bottom
  const band = iw / data.length
  const bw = Math.min(20, (band - 14) / 2)
  const y = (v: number) => M.top + ih - (v / top) * ih

  const bar = (x: number, v: number, cls: string) => {
    const h = Math.max(0, ih - (y(v) - M.top))
    if (h <= 0) return null
    const r = Math.min(4, h, bw / 2)
    const yb = M.top + ih
    // angoli arrotondati solo in cima, base quadrata
    return (
      <path
        className={cls}
        d={`M${x},${yb} V${yb - h + r} Q${x},${yb - h} ${x + r},${yb - h} H${x + bw - r} Q${x + bw},${yb - h} ${x + bw},${yb - h + r} V${yb} Z`}
      />
    )
  }

  return (
    <div className="viz" ref={ref}>
      <div className="legend">
        <span>
          <i className="key-bar series-in" /> Entrate
        </span>
        <span>
          <i className="key-bar series-out" /> Uscite
        </span>
      </div>
      <div className="viz-plot">
        <svg width={width} height={H} role="img" aria-label="Entrate e uscite per mese">
          {ticks.map((t) => (
            <g key={t}>
              <line className={t === 0 ? 'axis' : 'grid'} x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} />
              <text className="tick" x={M.left - 6} y={y(t)} dy="0.32em" textAnchor="end">
                {compactEuro(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const cx = M.left + band * i + band / 2
            const isSel = d.month === selected
            return (
              <g
                key={d.month}
                className={`col-group ${isSel ? 'selected' : ''}`}
                tabIndex={0}
                role="button"
                aria-label={`${longMonth(d.month)}: entrate ${formatEuro(d.income)}, uscite ${formatEuro(d.expense)}`}
                onClick={() => onSelect(d.month)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(d.month)}
                onPointerEnter={() => setTip({ x: cx, y: M.top, title: longMonth(d.month), rows: rows(d) })}
                onFocus={() => setTip({ x: cx, y: M.top, title: longMonth(d.month), rows: rows(d) })}
                onPointerLeave={() => setTip(null)}
                onBlur={() => setTip(null)}
              >
                <rect className="hit" x={M.left + band * i} y={M.top} width={band} height={ih} />
                {bar(cx - bw - 1, d.income, 'series-in')}
                {bar(cx + 1, d.expense, 'series-out')}
                <text className={`tick ${isSel ? 'tick-strong' : ''}`} x={cx} y={H - 8} textAnchor="middle">
                  {shortMonth(d.month)}
                </text>
              </g>
            )
          })}
        </svg>
        <Tooltip tip={tip} width={width} />
      </div>
      <button className="link small" onClick={() => setTable(!table)}>
        {table ? 'Nascondi tabella' : 'Mostra tabella'}
      </button>
      {table && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Mese</th>
              <th>Entrate</th>
              <th>Uscite</th>
              <th>Differenza</th>
            </tr>
          </thead>
          <tbody>
            {[...data].reverse().map((d) => (
              <tr key={d.month}>
                <td>{longMonth(d.month)}</td>
                <td>{formatEuro(d.income)}</td>
                <td>{formatEuro(d.expense)}</td>
                <td>{formatEuro(d.income - d.expense)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

const rows = (d: MonthFlow) => [
  { label: 'Entrate', value: formatEuro(d.income), color: 'var(--series-in)' },
  { label: 'Uscite', value: formatEuro(d.expense), color: 'var(--series-out)' },
  { label: 'Differenza', value: formatEuro(d.income - d.expense) },
]
