import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import { DEFAULT_CATEGORIES } from './defaults'
import type { Account, Budget, Category, NewTransaction, Transaction } from '../types'

interface DataState {
  loading: boolean
  error: string | null
  accounts: Account[]
  categories: Category[]
  transactions: Transaction[] // tutte, dalla più recente
  budgets: Budget[]
  balances: Map<string, number> // saldo per conto
  reload: () => Promise<void>
  saveTransaction: (t: NewTransaction, id?: string) => Promise<void>
  deleteTransaction: (id: string) => Promise<void>
  saveAccount: (a: Omit<Account, 'id'>, id?: string) => Promise<void>
  saveCategory: (c: Omit<Category, 'id'>, id?: string) => Promise<void>
  deleteCategory: (id: string) => Promise<void>
  /** Imposta il budget di una categoria dal mese indicato in poi; con amount null lo rimuove. */
  setBudget: (categoryId: string, month: string, amount: number | null) => Promise<void>
}

const DataContext = createContext<DataState | null>(null)

// Supabase restituisce i numeric come stringhe: li convertiamo.
const num = (v: unknown) => Number(v)

// Restituisce le righe (o [] se la query non ne restituisce) e trasforma gli errori in eccezioni.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function check(p: PromiseLike<{ data: any; error: { message: string } | null }>): Promise<any[]> {
  const { data, error } = await p
  if (error) throw new Error(error.message)
  return data ?? []
}

// Primo accesso: crea i conti e le categorie di partenza che mancano (una sola volta).
let seeding: Promise<[Account[], Category[]]> | null = null

async function seedDefaults(acc: Account[], cat: Category[]): Promise<[Account[], Category[]]> {
  if (acc.length === 0)
    acc = await check(
      supabase.from('accounts').insert([{ name: 'Conto corrente', kind: 'bank' }, { name: 'Contanti', kind: 'cash' }]).select(),
    )
  if (cat.length === 0) {
    cat = await check(supabase.from('categories').insert(DEFAULT_CATEGORIES).select())
    cat.sort((a, b) => a.name.localeCompare(b.name))
  }
  return [acc, cat]
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [accounts, setAccounts] = useState<Account[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])

  const reload = useCallback(async () => {
    try {
      setError(null)
      let [acc, cat, tx, bud]: [Account[], Category[], Transaction[], Budget[]] = await Promise.all([
        check(supabase.from('accounts').select('*').order('created_at')),
        check(supabase.from('categories').select('*').order('name')),
        check(
          supabase
            .from('transactions')
            .select('*')
            .order('date', { ascending: false })
            .order('created_at', { ascending: false }),
        ),
        check(supabase.from('budgets').select('*').order('month')),
      ])
      if (tx.length === 0 && (acc.length === 0 || cat.length === 0)) {
        seeding ??= seedDefaults(acc, cat).finally(() => (seeding = null))
        ;[acc, cat] = await seeding
      }
      setAccounts(acc.map((a) => ({ ...a, initial_balance: num(a.initial_balance) })))
      setCategories(cat)
      setTransactions(tx.map((t) => ({ ...t, amount: num(t.amount) })))
      setBudgets(bud.map((b) => ({ ...b, amount: num(b.amount), month: String(b.month).slice(0, 7) })))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const balances = useMemo(() => {
    const m = new Map(accounts.map((a) => [a.id, a.initial_balance]))
    const add = (id: string | null, v: number) => id && m.set(id, (m.get(id) ?? 0) + v)
    for (const t of transactions) {
      if (t.kind === 'income') add(t.account_id, t.amount)
      else if (t.kind === 'expense') add(t.account_id, -t.amount)
      else {
        add(t.account_id, -t.amount)
        add(t.to_account_id, t.amount)
      }
    }
    for (const [k, v] of m) m.set(k, Math.round(v * 100) / 100)
    return m
  }, [accounts, transactions])

  const upsert = useCallback(
    async (table: string, row: object, id?: string) => {
      await check(id ? supabase.from(table).update(row).eq('id', id) : supabase.from(table).insert(row))
      await reload()
    },
    [reload],
  )

  const remove = useCallback(
    async (table: string, id: string) => {
      await check(supabase.from(table).delete().eq('id', id))
      await reload()
    },
    [reload],
  )

  const setBudget = useCallback(
    async (categoryId: string, month: string, amount: number | null) => {
      const day = `${month}-01`
      if (amount === null) {
        // Rimuove il budget della categoria (tutti i mesi).
        await check(supabase.from('budgets').delete().eq('category_id', categoryId))
      } else {
        await check(
          supabase.from('budgets').upsert({ category_id: categoryId, month: day, amount }, { onConflict: 'user_id,category_id,month' }),
        )
      }
      await reload()
    },
    [reload],
  )

  const value: DataState = {
    loading,
    error,
    accounts,
    categories,
    transactions,
    budgets,
    setBudget,
    balances,
    reload,
    saveTransaction: (t, id) => upsert('transactions', t, id),
    deleteTransaction: (id) => remove('transactions', id),
    saveAccount: (a, id) => upsert('accounts', a, id),
    saveCategory: (c, id) => upsert('categories', c, id),
    deleteCategory: (id) => remove('categories', id),
  }

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData fuori da DataProvider')
  return ctx
}
