import { categoryIcon } from '../lib/categoryIcon'
import { formatEuro } from '../lib/format'
import type { BudgetStatus } from '../lib/analytics'
import { IconAlert } from './Icons'

/** Un meter per budget: il riempimento porta lo stato (ok / attenzione / superato), sempre con etichetta. */
export default function BudgetMeters({ items, onEdit }: { items: BudgetStatus[]; onEdit?: (categoryId: string) => void }) {
  return (
    <ul className="meters">
      {items.map((b) => {
        const state = b.ratio > 1 ? 'over' : b.ratio >= 0.8 ? 'warn' : 'ok'
        const left = b.limit - b.spent
        return (
          <li key={b.category.id}>
            <button className={`meter ${state}`} onClick={() => onEdit?.(b.category.id)} disabled={!onEdit}>
              <span className="meter-head">
                <span className="meter-name">
                  <span aria-hidden>{categoryIcon(b.category.name)}</span> {b.category.name}
                </span>
                <span className="meter-amount">
                  <strong>{formatEuro(b.spent)}</strong> <span className="muted">di {formatEuro(b.limit)}</span>
                </span>
              </span>
              <span className="meter-track" role="meter" aria-valuemin={0} aria-valuemax={b.limit} aria-valuenow={b.spent}>
                <span className="meter-fill" style={{ width: `${Math.min(b.ratio, 1) * 100}%` }} />
              </span>
              <span className={`meter-note ${state}`}>
                {state === 'over' && (
                  <>
                    <IconAlert /> Superato di {formatEuro(-left)}
                  </>
                )}
                {state === 'warn' && (
                  <>
                    <IconAlert /> Restano {formatEuro(left)} ({Math.round(b.ratio * 100)}% usato)
                  </>
                )}
                {state === 'ok' && <>Restano {formatEuro(left)}</>}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
