# Finanze personali

Web app installabile (PWA) per tenere traccia di entrate, uscite e saldi, da computer e da telefono.
I dati stanno su [Supabase](https://supabase.com) (database Postgres + login), quindi sono gli stessi su ogni dispositivo.

## Cosa fa (prima versione)

- Login con email e password; ogni utente vede solo i propri dati.
- Conti (conto corrente, contanti, carta, risparmi) con saldo iniziale; il saldo attuale si calcola dai movimenti.
- Movimenti: uscite, entrate e trasferimenti tra conti, con categoria, data e nota.
- Home con saldo totale, entrate/uscite del mese e ultimi movimenti.
- Elenco movimenti per mese, raggruppato per giorno, con filtri per categoria e conto.
- Gestione di conti e categorie (14 categorie di partenza create al primo accesso).
- Analisi: uscite per categoria, entrate/uscite degli ultimi 6 mesi, saldo degli ultimi 90 giorni.
- Budget mensili per categoria, con avvisi in Home all'80% e al superamento.
- Interfaccia per telefono (barra in basso) e computer (menu laterale), tema chiaro e scuro.

## Configurazione

1. Crea un progetto su supabase.com (regione Europa).
2. In **SQL Editor** esegui il contenuto di [`supabase/schema.sql`](supabase/schema.sql).
3. Copia `.env.example` in `.env.local` e inserisci Project URL e chiave anon.
4. Avvia in locale:

   ```sh
   npm install
   npm run dev
   ```

## Pubblicazione

Qualsiasi hosting statico va bene (es. Vercel o Netlify): comando di build `npm run build`, cartella `dist`,
e le due variabili `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` impostate nell'hosting.
In Supabase, sotto **Authentication → URL Configuration**, imposta come Site URL l'indirizzo pubblicato.

Dal telefono: apri l'indirizzo e scegli "Aggiungi alla schermata Home" per installarla come app.

## Struttura

- `src/lib/data.tsx` — caricamento e salvataggio dati su Supabase, calcolo saldi
- `src/screens/` — Home, Movimenti, Nuovo/Modifica movimento, Impostazioni, Login
- `supabase/schema.sql` — tabelle e regole di sicurezza (RLS)
