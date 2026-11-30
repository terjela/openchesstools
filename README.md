# Open Chess Tools

En verktøykasse med selvstendige verktøy for å bli bedre i sjakk. Laget for eget bruk, delt fritt med andre.

**[openchesstools.com](https://openchesstools.com)**

## Kom i gang

```sh
npm install
npm run dev
```

`npm run dev` og `npm run build` henter åpningsdataene (`stillinger.bin` og `tekster.json`, rundt 16 MB) fra en GitHub-release første gang. De er for store til git (ADR 0006, 0008).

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

## Feil og ønsker

Legg dem inn som [issues](../../issues). Velg mal for feil eller ønske.
