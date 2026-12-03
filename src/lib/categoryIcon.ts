// Icona per categoria, ricavata dal nome (nessun campo in più nel database).
const RULES: [RegExp, string][] = [
  [/casa|affitto|mutuo/i, '🏠'],
  [/bollett|luce|gas|telefon|internet/i, '💡'],
  [/spesa|aliment|supermerc/i, '🛒'],
  [/trasport|carburant|benzin|auto|treno/i, '🚗'],
  [/ristor|bar|caff/i, '☕'],
  [/salute|medic|farmac|cura/i, '💊'],
  [/abbigl|vestit/i, '👕'],
  [/svago|abbonam|tempo libero|sport/i, '🎬'],
  [/regal/i, '🎁'],
  [/viagg|vacanz/i, '✈️'],
  [/stipend|salari/i, '💼'],
  [/rimbors/i, '↩️'],
  [/entrat/i, '💰'],
]

export function categoryIcon(name: string | undefined) {
  if (!name) return '•'
  return RULES.find(([re]) => re.test(name))?.[1] ?? '📦'
}
