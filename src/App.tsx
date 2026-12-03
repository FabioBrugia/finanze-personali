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
import Analysis from './screens/Analysis'
import { IconChart, IconHome, IconList, IconPlus, IconSettings } from './components/Icons'

type Tab = 'home' | 'transactions' | 'analysis' | 'settings'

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

  const nav = (
    <>
      <TabButton current={tab} value="home" label="Home" icon={<IconHome />} onClick={setTab} />
      <TabButton current={tab} value="transactions" label="Movimenti" icon={<IconList />} onClick={setTab} />
      <TabButton current={tab} value="analysis" label="Analisi" icon={<IconChart />} onClick={setTab} />
      <TabButton current={tab} value="settings" label="Impostazioni" icon={<IconSettings />} onClick={setTab} />
    </>
  )

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">€</span> Finanze
        </div>
        <button className="primary new-btn" onClick={() => setEditing(null)}>
          <IconPlus /> Nuovo movimento
        </button>
        <nav>{nav}</nav>
      </aside>
      <main className="content">
        {tab === 'home' && (
          <Home onOpen={setEditing} onSeeAll={() => setTab('transactions')} onAnalysis={() => setTab('analysis')} />
        )}
        {tab === 'transactions' && <Transactions month={month} setMonth={setMonth} onOpen={setEditing} />}
        {tab === 'analysis' && <Analysis month={month} setMonth={setMonth} />}
        {tab === 'settings' && <Settings email={email} />}
      </main>
      <button className="fab" aria-label="Nuovo movimento" onClick={() => setEditing(null)}>
        <IconPlus />
      </button>
      <nav className="tabbar">{nav}</nav>
    </div>
  )
}

function TabButton(p: { current: Tab; value: Tab; label: string; icon: React.ReactNode; onClick: (t: Tab) => void }) {
  return (
    <button className={p.current === p.value ? 'active' : ''} aria-current={p.current === p.value ? 'page' : undefined} onClick={() => p.onClick(p.value)}>
      {p.icon}
      <span>{p.label}</span>
    </button>
  )
}
