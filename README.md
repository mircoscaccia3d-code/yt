# Anime Edit Rank

Classifica italiana degli anime edit più visti su YouTube Shorts.

## Avvio

1. Copia `.env.example` in `.env.local`.
2. Imposta `YOUTUBE_API_KEY` con una chiave YouTube Data API v3.
3. Installa e avvia:

```bash
npm install
npm run dev
```

Apri `http://localhost:3000`.

## Funzionamento

L'applicazione cerca Shorts pubblici per parole chiave anime, ordina i risultati per visualizzazioni e permette filtri giornalieri, settimanali e mensili.

## Storico visualizzazioni

La dashboard registra le visualizzazioni ad ogni caricamento della classifica. Con Supabase configurato, lo storico viene salvato nel database condiviso; senza configurazione resta disponibile una copia locale nel browser. Mostra un grafico complessivo e mini-grafici per ogni video. Le rilevazioni non vengono inventate o stimate.

## Configurazione Supabase

1. Crea un progetto su [Supabase](https://supabase.com).
2. Dallo SQL Editor esegui il file `supabase/migrations/20261211124500_create_ranking_snapshots.sql`.
3. Copia `.env.example` in `.env.local`.
4. Imposta `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
5. Imposta le stesse variabili anche nell'ambiente di pubblicazione.

## Filtri

- **Durata:** Shorts, video brevi (da 4 a 20 minuti) o qualsiasi durata.
- **Più popolari:** ordina per visualizzazioni correnti.
- **In tendenza:** stima la velocità rispetto alla visualizzazione usando visualizzazioni divise per ore dalla pubblicazione.
- **Più recenti:** ordina dalla pubblicazione più nuova.
- **Rilevanza:** usa la rilevanza restituita dalla ricerca YouTube.