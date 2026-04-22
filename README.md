# Hsmdle

Hsmdle is the High School Musical edition of the daily multi-mode guessing game line (same game logic as Once Upon A Guess / Pixadle).

## What is already included

- Full frontend game logic (classic, emoji, silhouette, song, card flow)
- Ranking UI + ranking API endpoints
- Cloudflare Pages Functions + KV-ready configuration
- LocalStorage persistence, scoring, and progression between modes

## What is intentionally missing

Per project setup, media/data assets are not included yet.  
You will add them later.

The code currently references these files:

- `src/data/hsm-characters.json`
- `src/data/hsm-songs.json`
- `src/data/hsm-cards.json`
- public assets like `/logo.png`, `/icon.png`, `/hsm-card-icon.png`, `/audio/melodies/*.mp3`, etc.

## Cloudflare KV

`wrangler.toml` is prepared with:

- `binding = "RANKINGS"` (matches the runtime code)
- placeholder IDs for production/preview KV namespaces

Replace those IDs before deploying.
