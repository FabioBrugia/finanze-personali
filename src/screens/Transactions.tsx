import { useState } from 'react'
import { useData } from '../lib/data'
import { dayLabel, formatEuro, monthLabel, shiftMonth } from '../lib/format'
import { monthTotals } from '../lib/summary'
import type { Transaction } from '../types'
import TransactionRow from '../components/TransactionRow'
import { IconChevron } from '../components/Icons'

interface Props {
  month: string
  setMonth: (m: string) => void
  onOpen: (t: Transaction) => void
}

export default function Transactions({ month, setMonth, onOpen }: Props) {
  const { transactions, categories, accounts } = useData()
  const [categoryId, setCategoryId] = useState('')
  const [accountId, setAccountId] = useState('')

  const list = transactions.filter(
    (t) =>
      t.date.startsWith(month) &&
      (!categoryId || t.category_id === categoryId) &&
      (!accountId || t.account_id === accountId || t.to_account_id === accountId),
  )
  const totals = monthTotals(list, month)

  const byDay = new Map<string, Transaction[]>()
  for (const t of list) byDay.set(t.date, [...(byDay.get(t.date) ?? []), t])

  return (
    <>
      <header className="page-head">
        <h1>Movimenti</h1>
        <div className="month-switch">
          <button aria-label="Mese precedente" onClick={() => setMonth(shiftMonth(month, -1))}>
            <IconChevron dir="left" />
          </button>
          <span>{monthLabel(month)}</span>
          <button aria-label="Mese successivo" onClick={() => setMonth(shiftMonth(month, 1))}>
            <IconChevron />
          </button>
        </div>
      </header>

      <div className="filters">
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Categoria">
          <option value="">Tutte le categorie</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select value={accountId} onChange={(e) => setAccountId(e.target.value)} aria-label="Conto">
          <option value="">Tutti i conti</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      <div className="card stats compact">
        <div>
          <span className="muted">Entrate</span>
          <strong className="income">{formatEuro(totals.income)}</strong>
        </div>
        <div>
          <span className="muted">Uscite</span>
          <strong className="expense">{formatEuro(totals.expense)}</strong>
        </div>
        <div>
          <span className="muted">Differenza</span>
          <strong className={totals.net < 0 ? 'neg' : ''}>{formatEuro(totals.net)}</strong>
        </div>
      </div>

      {list.length === 0 && <p className="muted center-text">Nessun movimento in questo mese.</p>}
      {[...byDay].map(([day, items]) => (
        <section key={day} className="card day">
          <h3>
            <span>{dayLabel(day)}</span>
            <span>{formatEuro(items.reduce((s, t) => s + (t.kind === 'income' ? t.amount : t.kind === 'expense' ? -t.amount : 0), 0))}</span>
          </h3>
          <ul className="list">
            {items.map((t) => (
              <TransactionRow key={t.id} t={t} onOpen={onOpen} />
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
