import type { Account, Budget, Category, Transaction } from '../types'
import { monthKey, shiftMonth } from './format'

const r2 = (n: number) => Math.round(n * 100) / 100

export interface CategorySpend {
  category: Category | null
  amount: number
  share: number // 0..1 sul totale uscite del mese
}

/** Uscite del mese per categoria, dalla più alta. */
export function spendByCategory(tx: Transaction[], categories: Category[], month: string): CategorySpend[] {
  const m = new Map<string | null, number>()
  for (const t of tx) {
    if (t.kind !== 'expense' || !t.date.startsWith(month)) continue
    m.set(t.category_id, (m.get(t.category_id) ?? 0) + t.amount)
  }
  const total = [...m.values()].reduce((a, b) => a + b, 0)
  return [...m.entries()]
    .map(([id, amount]) => ({
      category: categories.find((c) => c.id === id) ?? null,
      amount: r2(amount),
      share: total ? amount / total : 0,
    }))
    .sort((a, b) => b.amount - a.amount)
}

export interface MonthFlow {
  month: string
  income: number
  expense: number
}

/** Entrate e uscite degli ultimi n mesi, fino a `last` incluso. */
export function monthlyFlows(tx: Transaction[], last: string, n: number): MonthFlow[] {
  const months = Array.from({ length: n }, (_, i) => shiftMonth(last, i - n + 1))
  const map = new Map(months.map((m) => [m, { month: m, income: 0, expense: 0 }]))
  for (const t of tx) {
    const f = map.get(t.date.slice(0, 7))
    if (!f) continue
    if (t.kind === 'income') f.income += t.amount
    else if (t.kind === 'expense') f.expense += t.amount
  }
  return months.map((m) => {
    const f = map.get(m)!
    return { month: m, income: r2(f.income), expense: r2(f.expense) }
  })
}

export interface BalancePoint {
  date: string // YYYY-MM-DD
  balance: number
}

const iso = (d: Date) => `${monthKey(d)}-${String(d.getDate()).padStart(2, '0')}`

/** Saldo totale (conti attivi) a fine giornata per gli ultimi `days` giorni. */
export function balanceHistory(tx: Transaction[], accounts: Account[], days: number, today = new Date()): BalancePoint[] {
  const active = new Set(accounts.filter((a) => !a.archived).map((a) => a.id))
  const delta = (t: Transaction) => {
    let d = 0
    if (t.kind === 'income' && active.has(t.account_id)) d += t.amount
    if (t.kind === 'expense' && active.has(t.account_id)) d -= t.amount
    if (t.kind === 'transfer') {
      if (active.has(t.account_id)) d -= t.amount
      if (t.to_account_id && active.has(t.to_account_id)) d += t.amount
    }
    return d
  }
  const byDay = new Map<string, number>()
  for (const t of tx) byDay.set(t.date, (byDay.get(t.date) ?? 0) + delta(t))
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days + 1)
  const startIso = iso(start)
  let bal = accounts.filter((a) => active.has(a.id)).reduce((s, a) => s + a.initial_balance, 0)
  for (const [d, v] of byDay) if (d < startIso) bal += v
  const out: BalancePoint[] = []
  for (let i = 0; i < days; i++) {
    const d = iso(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
    bal += byDay.get(d) ?? 0
    out.push({ date: d, balance: r2(bal) })
  }
  return out
}

export interface BudgetStatus {
  category: Category
  limit: number
  spent: number
  ratio: number
}

/** Budget in vigore nel mese: per ogni categoria, l'ultimo impostato in un mese <= month. */
export function budgetStatus(budgets: Budget[], categories: Category[], tx: Transaction[], month: string): BudgetStatus[] {
  const latest = new Map<string, Budget>()
  for (const b of budgets) {
    if (b.month > month) continue
    const cur = latest.get(b.category_id)
    if (!cur || b.month > cur.month) latest.set(b.category_id, b)
  }
  const spend = new Map(spendByCategory(tx, categories, month).map((s) => [s.category?.id, s.amount]))
  return [...latest.values()]
    .map((b) => {
      const category = categories.find((c) => c.id === b.category_id)
      if (!category) return null
      const spent = spend.get(b.category_id) ?? 0
      return { category, limit: b.amount, spent, ratio: spent / b.amount }
    })
    .filter((x): x is BudgetStatus => x !== null)
    .sort((a, b) => b.ratio - a.ratio)
}
