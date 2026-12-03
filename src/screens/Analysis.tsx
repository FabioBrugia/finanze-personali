import { useMemo, useState, type FormEvent } from 'react'
import { useData } from '../lib/data'
import { formatEuro, monthKey, monthLabel, parseAmount, shiftMonth } from '../lib/format'
import { balanceHistory, budgetStatus, monthlyFlows, spendByCategory } from '../lib/analytics'
import { categoryIcon } from '../lib/categoryIcon'
import CategoryBars from '../components/charts/CategoryBars'
import MonthlyColumns from '../components/charts/MonthlyColumns'
import BalanceLine from '../components/charts/BalanceLine'
import BudgetMeters from '../components/BudgetMeters'
import { IconChevron } from '../components/Icons'

export default function Analysis({ month, setMonth }: { month: string; setMonth: (m: string) => void }) {
  const { transactions, categories, accounts, budgets } = useData()
  const [editBudget, setEditBudget] = useState<string | null | undefined>(undefined)

  const spend = useMemo(() => spendByCategory(transactions, categories, month), [transactions, categories, month])
  const flows = useMemo(() => monthlyFlows(transactions, month, 6), [transactions, month])
  const balance = useMemo(() => balanceHistory(transactions, accounts, 90), [transactions, accounts])
  const status = useMemo(() => budgetStatus(budgets, categories, transactions, month), [budgets, categories, transactions, month])

  const cur = flows[flows.length - 1]
  const prev = flows[flows.length - 2]
  const delta = prev && prev.expense > 0 ? (cur.expense - prev.expense) / prev.expense : null
  const isCurrent = month === monthKey()

  return (
    <>
      <header className="page-head">
        <h1>Analisi</h1>
        <div className="month-switch">
          <button aria-label="Mese precedente" onClick={() => setMonth(shiftMonth(month, -1))}>
            <IconChevron dir="left" />
          </button>
          <span>{monthLabel(month)}</span>
          <button aria-label="Mese successivo" onClick={() => setMonth(shiftMonth(month, 1))} disabled={isCurrent}>
            <IconChevron />
          </button>
        </div>
      </header>

      <div className="grid-2">
        <section className="card stat-row">
          <div className="stat">
            <span className="stat-label">Uscite del mese</span>
            <span className="stat-value">{formatEuro(cur.expense)}</span>
            {isCurrent && prev ? (
              // mese in corso: il confronto in percentuale sarebbe fuorviante
              <span className="stat-delta neutral">
                {monthLabel(prev.month).split(' ')[0]}: {formatEuro(prev.expense)}
              </span>
            ) : (
              delta !== null && (
                <span className={`stat-delta ${delta > 0 ? 'up-bad' : 'down-good'}`}>
                  {delta > 0 ? '▲' : '▼'} {Math.abs(Math.round(delta * 100))}% rispetto a {monthLabel(prev.month).split(' ')[0].toLowerCase()}
                </span>
              )
            )}
          </div>
          <div className="stat">
            <span className="stat-label">Entrate del mese</span>
            <span className="stat-value">{formatEuro(cur.income)}</span>
            <span className="stat-delta neutral">Risparmio {formatEuro(cur.income - cur.expense)}</span>
          </div>
        </section>

        <section className="card span-row-2">
          <div className="section-head">
            <h2>Dove vanno i soldi</h2>
          </div>
          <p className="subtitle">Uscite di {monthLabel(month).toLowerCase()} per categoria</p>
          <CategoryBars data={spend} />
        </section>

        <section className="card">
          <div className="section-head">
            <h2>Budget</h2>
            <button className="link" onClick={() => setEditBudget(null)}>
              + Imposta
            </button>
          </div>
          {status.length === 0 && editBudget === undefined && (
            <p className="muted">Nessun budget. Imposta un limite mensile per una categoria, ad esempio 150 € per Ristoranti e bar.</p>
          )}
          <BudgetMeters items={status} onEdit={(id) => setEditBudget(id)} />
          {editBudget !== undefined && (
            <BudgetEditor
              month={month}
              categoryId={editBudget}
              current={status.find((s) => s.category.id === editBudget)?.limit}
              suggestion={(id) => suggest(transactions, id, month)}
              onDone={() => setEditBudget(undefined)}
            />
          )}
        </section>

        <section className="card">
          <h2>Entrate e uscite</h2>
          <p className="subtitle">Ultimi 6 mesi · tocca un mese per vederlo</p>
          <MonthlyColumns data={flows} selected={month} onSelect={setMonth} />
        </section>

        <section className="card">
          <h2>Saldo totale</h2>
          <p className="subtitle">Ultimi 90 giorni, tutti i conti attivi</p>
          <BalanceLine data={balance} />
        </section>
      </div>
    </>
  )
}

/** Media delle uscite degli ultimi 3 mesi per la categoria, arrotondata ai 10 €. */
function suggest(tx: ReturnType<typeof useData>['transactions'], categoryId: string, month: string) {
  const months = [1, 2, 3].map((i) => shiftMonth(month, -i))
  const sum = tx
    .filter((t) => t.kind === 'expense' && t.category_id === categoryId && months.includes(t.date.slice(0, 7)))
    .reduce((s, t) => s + t.amount, 0)
  return sum > 0 ? Math.max(10, Math.ceil(sum / 3 / 10) * 10) : null
}

function BudgetEditor(p: {
  month: string
  categoryId: string | null
  current?: number
  suggestion: (id: string) => number | null
  onDone: () => void
}) {
  const { categories, setBudget } = useData()
  const expense = categories.filter((c) => c.kind === 'expense')
  const [categoryId, setCategoryId] = useState(p.categoryId ?? expense[0]?.id ?? '')
  const [amount, setAmount] = useState(p.current ? String(p.current).replace('.', ',') : '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const sugg = categoryId ? p.suggestion(categoryId) : null

  async function run(v: number | null) {
    setBusy(true)
    try {
      await setBudget(categoryId, p.month, v)
      p.onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setBusy(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const v = parseAmount(amount)
    if (!(v > 0)) return setError('Inserisci un importo valido.')
    void run(v)
  }

  return (
    <form className="form editor" onSubmit={submit}>
      <label>
        Categoria
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} disabled={p.categoryId !== null}>
          {expense.map((c) => (
            <option key={c.id} value={c.id}>
              {categoryIcon(c.name)} {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Limite mensile (€)
        <input inputMode="decimal" placeholder={sugg ? String(sugg) : '0,00'} value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      {sugg && !amount && (
        <button type="button" className="link small left" onClick={() => setAmount(String(sugg))}>
          Usa {formatEuro(sugg)} (media degli ultimi 3 mesi)
        </button>
      )}
      <p className="muted small">Vale da {monthLabel(p.month).toLowerCase()} in poi.</p>
      {error && <p className="error">{error}</p>}
      <div className="buttons">
        {p.categoryId && (
          <button type="button" className="danger" disabled={busy} onClick={() => void run(null)}>
            Rimuovi
          </button>
        )}
        <button type="button" onClick={p.onDone}>
          Annulla
        </button>
        <button className="primary" disabled={busy}>
          Salva
        </button>
      </div>
    </form>
  )
}
