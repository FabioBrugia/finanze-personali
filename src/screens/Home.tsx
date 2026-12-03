import { useMemo } from 'react'
import { useData } from '../lib/data'
import { formatEuro, monthKey, monthLabel } from '../lib/format'
import { monthTotals } from '../lib/summary'
import { budgetStatus, spendByCategory } from '../lib/analytics'
import type { Transaction } from '../types'
import TransactionRow from '../components/TransactionRow'
import CategoryBars from '../components/charts/CategoryBars'
import BudgetMeters from '../components/BudgetMeters'

interface Props {
  onOpen: (t: Transaction) => void
  onSeeAll: () => void
  onAnalysis: () => void
}

export default function Home({ onOpen, onSeeAll, onAnalysis }: Props) {
  const { accounts, categories, transactions, balances, budgets } = useData()
  const month = monthKey()
  const totals = monthTotals(transactions, month)
  const active = accounts.filter((a) => !a.archived)
  const total = active.reduce((s, a) => s + (balances.get(a.id) ?? 0), 0)
  const top = useMemo(() => spendByCategory(transactions, categories, month).slice(0, 4), [transactions, categories, month])
  const alerts = useMemo(
    () => budgetStatus(budgets, categories, transactions, month).filter((b) => b.ratio >= 0.8),
    [budgets, categories, transactions, month],
  )
  const hour = new Date().getHours()
  const greeting = hour < 13 ? 'Buongiorno' : hour < 18 ? 'Buon pomeriggio' : 'Buonasera'

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">{greeting}</p>
          <h1>{monthLabel(month)}</h1>
        </div>
      </header>

      <div className="grid-2">
        <section className="hero">
          <span className="hero-label">Saldo totale</span>
          <strong className="hero-value">{formatEuro(total)}</strong>
          <div className="hero-accounts">
            {active.map((a) => (
              <span key={a.id}>
                {a.name} <b>{formatEuro(balances.get(a.id) ?? 0)}</b>
              </span>
            ))}
          </div>
          <div className="hero-flows">
            <div>
              <span>Entrate</span>
              <b>+{formatEuro(totals.income)}</b>
            </div>
            <div>
              <span>Uscite</span>
              <b>−{formatEuro(totals.expense)}</b>
            </div>
            <div>
              <span>Risparmio</span>
              <b>{formatEuro(totals.net)}</b>
            </div>
          </div>
        </section>

        {alerts.length > 0 && (
          <section className="card">
            <div className="section-head">
              <h2>Budget da tenere d'occhio</h2>
              <button className="link" onClick={onAnalysis}>
                Tutti
              </button>
            </div>
            <BudgetMeters items={alerts} />
          </section>
        )}

        <section className="card">
          <div className="section-head">
            <h2>Spese principali</h2>
            <button className="link" onClick={onAnalysis}>
              Analisi
            </button>
          </div>
          <CategoryBars data={top} />
        </section>

        <section className="card">
          <div className="section-head">
            <h2>Ultimi movimenti</h2>
            {transactions.length > 6 && (
              <button className="link" onClick={onSeeAll}>
                Vedi tutti
              </button>
            )}
          </div>
          {transactions.length === 0 ? (
            <p className="muted">Nessun movimento. Tocca + per aggiungere il primo.</p>
          ) : (
            <ul className="list">
              {transactions.slice(0, 6).map((t) => (
                <TransactionRow key={t.id} t={t} onOpen={onOpen} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
