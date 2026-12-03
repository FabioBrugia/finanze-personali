import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const { data, error } =
      mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
    setBusy(false)
    if (error) setMsg({ text: translate(error.message), error: true })
    else if (mode === 'signup' && !data.session)
      setMsg({ text: 'Ti abbiamo inviato un\'email: apri il link per confermare l\'account, poi accedi.' })
  }

  return (
    <main className="center login">
      <h1>Finanze personali</h1>
      <form onSubmit={submit} className="card form">
        <label>
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {msg && <p className={msg.error ? 'error' : 'muted'}>{msg.text}</p>}
        <button className="primary" disabled={busy}>
          {busy ? 'Attendi…' : mode === 'login' ? 'Accedi' : 'Crea account'}
        </button>
      </form>
      <button className="link" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
        {mode === 'login' ? 'Non hai un account? Registrati' : 'Hai già un account? Accedi'}
      </button>
    </main>
  )
}

function translate(m: string) {
  if (/invalid login/i.test(m)) return 'Email o password non corrette.'
  if (/email not confirmed/i.test(m)) return 'Devi prima confermare l\'email dal link che ti abbiamo inviato.'
  if (/already registered/i.test(m)) return 'Esiste già un account con questa email.'
  return m
}
