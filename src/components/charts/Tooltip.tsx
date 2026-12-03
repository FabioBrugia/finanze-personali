export interface TipRow {
  label: string
  value: string
  color?: string
}

export interface TipState {
  x: number
  y: number
  title: string
  rows: TipRow[]
}

/** Tooltip HTML posizionato dentro un contenitore `position: relative`. */
export function Tooltip({ tip, width }: { tip: TipState | null; width: number }) {
  if (!tip) return null
  const left = Math.min(Math.max(tip.x, 70), width - 70)
  return (
    <div className="viz-tip" style={{ left, top: tip.y }} role="status">
      <div className="viz-tip-title">{tip.title}</div>
      {tip.rows.map((r) => (
        <div key={r.label} className="viz-tip-row">
          {r.color ? <span className="key-line" style={{ background: r.color }} /> : <span className="key-line" />}
          <strong>{r.value}</strong>
          <span>{r.label}</span>
        </div>
      ))}
    </div>
  )
}
