import { useData } from '../lib/data'
import { formatEuro, monthKey, monthLabel } from '../lib/format'
import { monthTotals } from '../lib/summary'
import type { Transaction } from '../types'
import TransactionRow from '../components/TransactionRow'

export default function Home({ onOpen, onSeeAll }: { onOpen: (t: Transaction) => void; onSeeAll: () => void }) {
  const { accounts, transactions, balances } = useData()
  const month = monthKey()
  const totals = monthTotals(transactions, month)
  const active = accounts.filter((a) => !a.archived)
  const total = active.reduce((s, a) => s + (balances.get(a.id) ?? 0), 0)

  return (
    <>
      <section className="card hero">
        <span className="muted">Saldo totale</span>
        <strong className={total < 0 ? 'neg' : ''}>{formatEuro(total)}</strong>
        <div className="accounts">
          {active.map((a) => (
            <span key={a.id}>
              {a.name}: {formatEuro(balances.get(a.id) ?? 0)}
            </span>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>{monthLabel(month)}</h2>
        <div className="stats">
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
      </section>

      <section className="card">
        <div className="section-head">
          <h2>Ultimi movimenti</h2>
          {transactions.length > 5 && (
            <button className="link" onClick={onSeeAll}>
              Vedi tutti
            </button>
          )}
        </div>
        {transactions.length === 0 ? (
          <p className="muted">Nessun movimento. Tocca + per aggiungere il primo.</p>
        ) : (
          <ul className="list">
            {transactions.slice(0, 5).map((t) => (
              <TransactionRow key={t.id} t={t} onOpen={onOpen} />
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
