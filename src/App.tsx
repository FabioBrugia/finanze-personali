import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isConfigured, supabase } from './lib/supabase'
import { DataProvider, useData } from './lib/data'
import { monthKey } from './lib/format'
import type { Transaction } from './types'
import Login from './screens/Login'
import Home from './screens/Home'
import Transactions from './screens/Transactions'
import Settings from './screens/Settings'
import TransactionForm from './screens/TransactionForm'

type Tab = 'home' | 'transactions' | 'settings'

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    if (!isConfigured) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!isConfigured) {
    return (
      <main className="center">
        <h1>Configurazione mancante</h1>
        <p>
          Crea un file <code>.env.local</code> con <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code>{' '}
          (vedi README).
        </p>
      </main>
    )
  }
  if (session === undefined) return <main className="center muted">Caricamento…</main>
  if (!session) return <Login />

  return (
    <DataProvider key={session.user.id}>
      <Shell email={session.user.email ?? ''} />
    </DataProvider>
  )
}

function Shell({ email }: { email: string }) {
  const { loading, error, reload } = useData()
  const [tab, setTab] = useState<Tab>('home')
  const [month, setMonth] = useState(monthKey())
  // undefined = form chiuso, null = nuovo movimento, Transaction = modifica
  const [editing, setEditing] = useState<Transaction | null | undefined>(undefined)

  if (loading) return <main className="center muted">Caricamento dati…</main>
  if (error)
    return (
      <main className="center">
        <p className="error">Errore: {error}</p>
        <button onClick={() => void reload()}>Riprova</button>
      </main>
    )

  if (editing !== undefined) return <TransactionForm initial={editing} onClose={() => setEditing(undefined)} />

  return (
    <div className="app">
      <main className="content">
        {tab === 'home' && <Home onOpen={setEditing} onSeeAll={() => setTab('transactions')} />}
        {tab === 'transactions' && <Transactions month={month} setMonth={setMonth} onOpen={setEditing} />}
        {tab === 'settings' && <Settings email={email} />}
      </main>
      <button className="fab" aria-label="Nuovo movimento" onClick={() => setEditing(null)}>
        +
      </button>
      <nav className="tabbar">
        <TabButton current={tab} value="home" label="Home" icon="⌂" onClick={setTab} />
        <TabButton current={tab} value="transactions" label="Movimenti" icon="☰" onClick={setTab} />
        <TabButton current={tab} value="settings" label="Impostazioni" icon="⚙" onClick={setTab} />
      </nav>
    </div>
  )
}

function TabButton(p: { current: Tab; value: Tab; label: string; icon: string; onClick: (t: Tab) => void }) {
  return (
    <button className={p.current === p.value ? 'active' : ''} onClick={() => p.onClick(p.value)}>
      <span aria-hidden>{p.icon}</span>
      {p.label}
    </button>
  )
}
