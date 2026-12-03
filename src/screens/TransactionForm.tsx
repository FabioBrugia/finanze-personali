import { useState, type FormEvent } from 'react'
import { useData } from '../lib/data'
import { parseAmount, todayIso } from '../lib/format'
import type { Transaction, TransactionKind } from '../types'

const KIND_LABEL: Record<TransactionKind, string> = { expense: 'Uscita', income: 'Entrata', transfer: 'Trasferimento' }

export default function TransactionForm({ initial, onClose }: { initial: Transaction | null; onClose: () => void }) {
  const { accounts, categories, saveTransaction, deleteTransaction } = useData()
  const active = accounts.filter((a) => !a.archived || a.id === initial?.account_id || a.id === initial?.to_account_id)

  const [kind, setKind] = useState<TransactionKind>(initial?.kind ?? 'expense')
  const [amount, setAmount] = useState(initial ? String(initial.amount).replace('.', ',') : '')
  const [date, setDate] = useState(initial?.date ?? todayIso())
  const [accountId, setAccountId] = useState(initial?.account_id ?? active[0]?.id ?? '')
  const [toAccountId, setToAccountId] = useState(initial?.to_account_id ?? active[1]?.id ?? '')
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? '')
  const [note, setNote] = useState(initial?.note ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cats = categories.filter((c) => c.kind === kind)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const value = parseAmount(amount)
    if (!(value > 0)) return setError('Inserisci un importo valido, ad esempio 12,50.')
    if (!accountId) return setError('Scegli un conto.')
    if (kind === 'transfer' && (!toAccountId || toAccountId === accountId))
      return setError('Scegli due conti diversi per il trasferimento.')
    if (kind !== 'transfer' && !categoryId) return setError('Scegli una categoria.')
    setBusy(true)
    setError(null)
    try {
      await saveTransaction(
        {
          kind,
          amount: value,
          date,
          account_id: accountId,
          to_account_id: kind === 'transfer' ? toAccountId : null,
          category_id: kind === 'transfer' ? null : categoryId,
          note: note.trim() || null,
        },
        initial?.id,
      )
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  async function remove() {
    if (!initial || !window.confirm('Eliminare questo movimento?')) return
    setBusy(true)
    try {
      await deleteTransaction(initial.id)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  return (
    <div className="app form-page">
      <header className="topbar">
        <button className="link" onClick={onClose}>
          Annulla
        </button>
        <h1>{initial ? 'Modifica movimento' : 'Nuovo movimento'}</h1>
        <span />
      </header>
      <main className="content">
        <form className="card form" onSubmit={submit}>
          <div className="segmented" role="radiogroup" aria-label="Tipo">
            {(Object.keys(KIND_LABEL) as TransactionKind[]).map((k) => (
              <button
                type="button"
                key={k}
                role="radio"
                aria-checked={kind === k}
                className={kind === k ? `active ${k}` : ''}
                onClick={() => {
                  setKind(k)
                  setCategoryId('')
                }}
              >
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>

          <label>
            Importo (€)
            <input
              className="big"
              inputMode="decimal"
              placeholder="0,00"
              autoFocus={!initial}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>

          {kind !== 'transfer' && (
            <fieldset>
              <legend>Categoria</legend>
              <div className="chips">
                {cats.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    className={categoryId === c.id ? 'chip active' : 'chip'}
                    style={{ '--chip': c.color } as React.CSSProperties}
                    onClick={() => setCategoryId(c.id)}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <label>
            {kind === 'transfer' ? 'Da conto' : 'Conto'}
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              {active.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>

          {kind === 'transfer' && (
            <label>
              A conto
              <select value={toAccountId} onChange={(e) => setToAccountId(e.target.value)}>
                {active.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label>
            Data
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          <label>
            Nota (facoltativa)
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
          </label>

          {error && <p className="error">{error}</p>}

          <button className="primary" disabled={busy}>
            {busy ? 'Salvataggio…' : 'Salva'}
          </button>
          {initial && (
            <button type="button" className="danger" disabled={busy} onClick={() => void remove()}>
              Elimina movimento
            </button>
          )}
        </form>
      </main>
    </div>
  )
}
