import { useData } from '../lib/data'
import { categoryIcon } from '../lib/categoryIcon'
import { formatEuro } from '../lib/format'
import type { Transaction } from '../types'

export default function TransactionRow({ t, onOpen }: { t: Transaction; onOpen: (t: Transaction) => void }) {
  const { categories, accounts } = useData()
  const cat = categories.find((c) => c.id === t.category_id)
  const acc = accounts.find((a) => a.id === t.account_id)
  const to = accounts.find((a) => a.id === t.to_account_id)
  const title = t.kind === 'transfer' ? 'Trasferimento' : (cat?.name ?? 'Senza categoria')
  const note = t.note?.replace(/\s*\[import PDF\]$/, '')
  const sub = t.kind === 'transfer' ? `${acc?.name ?? '?'} → ${to?.name ?? '?'}` : note || acc?.name
  const sign = t.kind === 'income' ? '+' : t.kind === 'expense' ? '−' : ''
  const color = t.kind === 'transfer' ? '#94a3b8' : (cat?.color ?? '#94a3b8')
  return (
    <li>
      <button className="row" onClick={() => onOpen(t)}>
        <span className="avatar" style={{ '--c': color } as React.CSSProperties} aria-hidden>
          {t.kind === 'transfer' ? '⇄' : categoryIcon(cat?.name)}
        </span>
        <span className="row-main">
          <span className="row-title">{title}</span>
          {sub && <span className="row-sub">{sub}</span>}
        </span>
        <span className={`amount ${t.kind}`}>
          {sign}
          {formatEuro(t.amount)}
        </span>
      </button>
    </li>
  )
}
