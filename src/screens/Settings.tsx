import { useState, type FormEvent } from 'react'
import { useData } from '../lib/data'
import { formatEuro, parseAmount } from '../lib/format'
import { supabase } from '../lib/supabase'
import { ACCOUNT_KIND_LABEL, type Account, type AccountKind, type Category, type CategoryKind } from '../types'

export default function Settings({ email }: { email: string }) {
  return (
    <>
      <header className="page-head">
        <h1>Impostazioni</h1>
      </header>
      <Accounts />
      <Categories />
      <section className="card">
        <h2>Account</h2>
        <p className="muted">Accesso come {email}</p>
        <button onClick={() => void supabase.auth.signOut()}>Esci</button>
      </section>
    </>
  )
}

function Accounts() {
  const { accounts, balances, saveAccount } = useData()
  const [editing, setEditing] = useState<Account | null | undefined>(undefined)

  return (
    <section className="card">
      <div className="section-head">
        <h2>Conti</h2>
        <button className="link" onClick={() => setEditing(null)}>
          + Aggiungi
        </button>
      </div>
      <ul className="list">
        {accounts.map((a) => (
          <li key={a.id}>
            <button className={a.archived ? 'row archived' : 'row'} onClick={() => setEditing(a)}>
              <span className="row-main">
                <span className="row-title">{a.name}</span>
                <span className="row-sub">
                  {ACCOUNT_KIND_LABEL[a.kind]}
                  {a.archived && ' · archiviato'}
                </span>
              </span>
              <span className="amount">{formatEuro(balances.get(a.id) ?? 0)}</span>
            </button>
          </li>
        ))}
      </ul>
      {editing !== undefined && (
        <AccountEditor
          initial={editing}
          onSave={async (a) => {
            await saveAccount(a, editing?.id)
            setEditing(undefined)
          }}
          onCancel={() => setEditing(undefined)}
        />
      )}
    </section>
  )
}

function AccountEditor(p: {
  initial: Account | null
  onSave: (a: Omit<Account, 'id'>) => Promise<void>
  onCancel: () => void
}) {
  const [name, setName] = useState(p.initial?.name ?? '')
  const [kind, setKind] = useState<AccountKind>(p.initial?.kind ?? 'bank')
  const [initial, setInitial] = useState(p.initial ? String(p.initial.initial_balance).replace('.', ',') : '0')
  const [archived, setArchived] = useState(p.initial?.archived ?? false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const neg = initial.trim().startsWith('-')
    const v = parseAmount(initial.replace('-', ''))
    if (Number.isNaN(v)) return setError('Saldo iniziale non valido.')
    try {
      await p.onSave({ name: name.trim(), kind, initial_balance: neg ? -v : v, archived })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <form className="form editor" onSubmit={submit}>
      <label>
        Nome
        <input required value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Tipo
        <select value={kind} onChange={(e) => setKind(e.target.value as AccountKind)}>
          {Object.entries(ACCOUNT_KIND_LABEL).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <label>
        Saldo iniziale (€)
        <input inputMode="decimal" value={initial} onChange={(e) => setInitial(e.target.value)} />
      </label>
      {p.initial && (
        <label className="check">
          <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} />
          Archiviato (non più usato)
        </label>
      )}
      {error && <p className="error">{error}</p>}
      <div className="buttons">
        <button type="button" onClick={p.onCancel}>
          Annulla
        </button>
        <button className="primary">Salva</button>
      </div>
    </form>
  )
}

function Categories() {
  const { categories, transactions, saveCategory, deleteCategory } = useData()
  const [editing, setEditing] = useState<Category | null | undefined>(undefined)

  return (
    <section className="card">
      <div className="section-head">
        <h2>Categorie</h2>
        <button className="link" onClick={() => setEditing(null)}>
          + Aggiungi
        </button>
      </div>
      {(['expense', 'income'] as CategoryKind[]).map((k) => (
        <div key={k}>
          <h3>{k === 'expense' ? 'Uscite' : 'Entrate'}</h3>
          <div className="chips">
            {categories
              .filter((c) => c.kind === k)
              .map((c) => (
                <button
                  key={c.id}
                  className="chip active"
                  style={{ '--chip': c.color } as React.CSSProperties}
                  onClick={() => setEditing(c)}
                >
                  {c.name}
                </button>
              ))}
          </div>
        </div>
      ))}
      {editing !== undefined && (
        <CategoryEditor
          initial={editing}
          used={editing ? transactions.filter((t) => t.category_id === editing.id).length : 0}
          onSave={async (c) => {
            await saveCategory(c, editing?.id)
            setEditing(undefined)
          }}
          onDelete={async () => {
            if (editing) await deleteCategory(editing.id)
            setEditing(undefined)
          }}
          onCancel={() => setEditing(undefined)}
        />
      )}
    </section>
  )
}

function CategoryEditor(p: {
  initial: Category | null
  used: number
  onSave: (c: Omit<Category, 'id'>) => Promise<void>
  onDelete: () => Promise<void>
  onCancel: () => void
}) {
  const [name, setName] = useState(p.initial?.name ?? '')
  const [kind, setKind] = useState<CategoryKind>(p.initial?.kind ?? 'expense')
  const [color, setColor] = useState(p.initial?.color ?? '#64748b')
  const [error, setError] = useState<string | null>(null)

  const run = async (f: () => Promise<void>) => {
    try {
      await f()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <form
      className="form editor"
      onSubmit={(e) => {
        e.preventDefault()
        void run(() => p.onSave({ name: name.trim(), kind, color }))
      }}
    >
      <label>
        Nome
        <input required value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Tipo
        <select value={kind} onChange={(e) => setKind(e.target.value as CategoryKind)} disabled={p.used > 0}>
          <option value="expense">Uscita</option>
          <option value="income">Entrata</option>
        </select>
      </label>
      <label>
        Colore
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
      </label>
      {error && <p className="error">{error}</p>}
      <div className="buttons">
        <button type="button" onClick={p.onCancel}>
          Annulla
        </button>
        <button className="primary">Salva</button>
      </div>
      {p.initial && (
        <button
          type="button"
          className="danger"
          onClick={() => {
            const msg = p.used
              ? `Questa categoria ha ${p.used} movimenti, che resteranno senza categoria. Eliminarla?`
              : 'Eliminare questa categoria?'
            if (window.confirm(msg)) void run(p.onDelete)
          }}
        >
          Elimina categoria
        </button>
      )}
    </form>
  )
}
