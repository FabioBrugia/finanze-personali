import type { CategoryKind } from '../types'

export const DEFAULT_CATEGORIES: { name: string; kind: CategoryKind; color: string }[] = [
  { name: 'Casa', kind: 'expense', color: '#6366f1' },
  { name: 'Bollette', kind: 'expense', color: '#0ea5e9' },
  { name: 'Spesa alimentare', kind: 'expense', color: '#22c55e' },
  { name: 'Trasporti', kind: 'expense', color: '#f59e0b' },
  { name: 'Ristoranti e bar', kind: 'expense', color: '#ef4444' },
  { name: 'Salute', kind: 'expense', color: '#14b8a6' },
  { name: 'Abbigliamento', kind: 'expense', color: '#ec4899' },
  { name: 'Svago e abbonamenti', kind: 'expense', color: '#8b5cf6' },
  { name: 'Regali', kind: 'expense', color: '#f97316' },
  { name: 'Viaggi', kind: 'expense', color: '#06b6d4' },
  { name: 'Altro', kind: 'expense', color: '#64748b' },
  { name: 'Stipendio', kind: 'income', color: '#16a34a' },
  { name: 'Rimborsi', kind: 'income', color: '#2563eb' },
  { name: 'Altre entrate', kind: 'income', color: '#0d9488' },
]
