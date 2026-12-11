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

La dashboard registra nel browser le visualizzazioni raccolte ad ogni caricamento della classifica. Mostra un grafico complessivo e mini-grafici per ogni video. Lo storico dipende dalle rilevazioni effettuate dall'utente su questo dispositivo e non viene inventato o stimato.