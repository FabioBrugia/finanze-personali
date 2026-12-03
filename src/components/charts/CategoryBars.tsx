import { useState } from 'react'
import { categoryIcon } from '../../lib/categoryIcon'
import { formatEuro } from '../../lib/format'
import type { CategorySpend } from '../../lib/analytics'

/**
 * Uscite per categoria: barre orizzontali, una sola serie (un solo colore),
 * valore sulla punta. L'identità della categoria è data dal nome + icona, non dal colore.
 */
export default function CategoryBars({ data, onSelect }: { data: CategorySpend[]; onSelect?: (id: string | null) => void }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(...data.map((d) => d.amount), 1)
  if (data.length === 0) return <p className="muted">Nessuna uscita in questo mese.</p>
  return (
    <ul className="hbars" aria-label="Uscite per categoria">
      {data.map((d, i) => {
        const name = d.category?.name ?? 'Senza categoria'
        const pct = Math.round(d.share * 100)
        return (
          <li key={d.category?.id ?? 'none'}>
            <button
              className={`hbar ${active === i ? 'active' : ''}`}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => onSelect?.(d.category?.id ?? null)}
              aria-label={`${name}: ${formatEuro(d.amount)}, ${pct}% delle uscite`}
            >
              <span className="hbar-label">
                <span className="hbar-icon" aria-hidden>
                  {categoryIcon(d.category?.name)}
                </span>
                <span className="hbar-name">{name}</span>
                <span className="hbar-pct">{pct}%</span>
              </span>
              <span className="hbar-track">
                <span className="hbar-fill" style={{ width: `${Math.max((d.amount / max) * 100, 1.5)}%` }} />
                <span className="hbar-value">{formatEuro(d.amount)}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
