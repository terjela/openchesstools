# Openchesstools

En verktøykasse med selvstendige verktøy for å bli bedre i sjakk. Laget for eget bruk, delt fritt med andre.

**[openchesstools.com](https://openchesstools.com)**

## Kom i gang

```sh
npm install
npm run dev
```

`npm run dev` og `npm run build` henter åpningsdataene (`stillinger.bin` og `tekster.json`, rundt 16 MB) fra en GitHub-release første gang. De er for store til git (ADR 0006, 0008).

De henter også Maia-3 (`public/maia/maia3-5m.fp16.onnx`, 11 MB) fra Hugging Face, som partianalysen og vaktposten bruker (ADR 0015, 0016). Filen er låst til en fast revisjon og sjekkes mot sha-256 i `scripts/hent-maia.mjs`.

## Åpningsdata

Dataene bygges fra Lichess sine partiarkiver med `npm run data`. Det tar timer. Etterpå:

1. Øk `DATA_VERSJON` i `scripts/datarelease.mjs`.
2. `npm run publiser-data` laster filene opp som en ny release (krever `gh`).
3. Commit endringen, så henter bygget de nye filene.

## Publisering

Cloudflare (Workers med statiske filer, se `wrangler.jsonc`) bygger og publiserer `main` til openchesstools.com ved hver push. Andre grener får en egen forhåndsvisning.

- Byggekommando: `npm run build`
- Deploy-kommando: `npx wrangler deploy` (andre grener: `npx wrangler versions upload`)
- Node-versjon: `.node-version`

## App og uten nett

Nettstedet er en PWA: det kan installeres som en app og virker uten nett etter første besøk (ADR 0011). Service workeren er `src/ramme/sw.js`, og byggingen legger inn listen over filene (`vite.config.ts`). Den er bare med i det bygde nettstedet, ikke i `npm run dev`; prøv den med `npm run build` og `npm run preview`. Ikonene i `public/ikoner/` lages med `node scripts/lag-ikoner.mjs`.

## Kontoer

Innlogging er frivillig og gjøres med Clerk (ADR 0010). Treningsdataene til dem som logger inn, ligger i en D1-database bak Workeren i `worker/`, som bare tar `/api/*`.

- Clerk har én instans for produksjon, som bare virker på openchesstools.com, og én for testing, som forhåndsvisningene og lokal utvikling bruker. De offentlige nøklene står i `.env`.
- De hemmelige nøklene er hemmelighetene `CLERK_SECRET_KEY` (produksjon) og `CLERK_SECRET_KEY_TEST` på Workeren i Cloudflare, aldri i git.
- Databasen er koblet til Workeren som `DB` i `wrangler.jsonc`. Tabellen lages av Workeren selv.
- Mangler en av dem, svarer API-et at kontoer ikke er satt opp, og appen virker lokalt som før.

`npm run dev` har ikke Workeren. For å prøve API-et lokalt: `npm run build`, så `npx wrangler dev`.

## Lisens

Openchesstools er fri programvare under GPL-3.0 (`LICENSE`). Det bruker Stockfish (GPL-3.0) og Maia-3 fra CSSLab ved University of Toronto (AGPL-3.0, både koden og vektene; se ADR 0015).

## Feil og ønsker

Legg dem inn som [issues](../../issues). Velg mal for feil eller ønske.
