export type AccountKind = 'bank' | 'cash' | 'card' | 'savings'
export type CategoryKind = 'income' | 'expense'
export type TransactionKind = 'income' | 'expense' | 'transfer'

export interface Account {
  id: string
  name: string
  kind: AccountKind
  initial_balance: number
  archived: boolean
}

export interface Category {
  id: string
  name: string
  kind: CategoryKind
  color: string
}

export interface Transaction {
  id: string
  date: string // YYYY-MM-DD
  amount: number // sempre positivo
  kind: TransactionKind
  account_id: string
  to_account_id: string | null
  category_id: string | null
  note: string | null
}

export type NewTransaction = Omit<Transaction, 'id'>

export const ACCOUNT_KIND_LABEL: Record<AccountKind, string> = {
  bank: 'Conto corrente',
  cash: 'Contanti',
  card: 'Carta',
  savings: 'Risparmi',
}

export interface Budget {
  id: string
  category_id: string
  month: string // YYYY-MM: vale da questo mese in poi, finché non ne viene impostato uno nuovo
  amount: number
}
