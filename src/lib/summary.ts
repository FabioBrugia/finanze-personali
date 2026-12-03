import type { Transaction } from '../types'

export function monthTotals(transactions: Transaction[], month: string) {
  let income = 0
  let expense = 0
  for (const t of transactions) {
    if (!t.date.startsWith(month)) continue
    if (t.kind === 'income') income += t.amount
    else if (t.kind === 'expense') expense += t.amount
  }
  return { income: round(income), expense: round(expense), net: round(income - expense) }
}

const round = (n: number) => Math.round(n * 100) / 100
