---
status: accepted
---

# Appen virker uten nett og kan installeres (PWA)

Verktøykassen kan installeres som en app på mobil og PC, og virker uten nett når den har vært åpnet én gang. Alt treningen trenger finnes allerede i nettleseren: stillingslageret (ADR 0008), Stockfish (ADR 0004) og fremdriften (ADR 0010, med utboks når nettet er borte). Det som manglet, var å ta vare på selve filene.

En service worker (`src/ramme/sw.js`) gjør det. Den er håndskrevet, uten Workbox eller vite-plugin-pwa: den er rundt hundre linjer, og et eget tillegg i `vite.config.ts` setter inn listen over filene etter byggingen. Slik kommer også filene fra `public/` med, som stillingslageret og Stockfish.

- Hver fil i `dist` får en revisjon, et kort sha-256 av innholdet, og lagres under adressen med revisjonen bak. En fil som ikke er endret, blir liggende fra én versjon til den neste. Stillingslageret på 16 MB lastes altså bare ned på nytt når dataene endres.
- Appen lagres når service workeren installeres. Filer over 1 MB (stillingslageret og Stockfish) hentes like etterpå, så en ny versjon ikke venter på dem, og de lagres uansett første gang de brukes.
- Filene og sidene tas fra lageret først, også `index.html`. Siden og filene den peker på er da alltid fra samme versjon.
- En ny versjon tas ikke i bruk av seg selv. Appen sier fra at en ny versjon er klar, og brukeren laster inn på nytt når det passer. Ellers tas den i bruk neste gang appen åpnes, når alle faner er lukket.
- `/api/*` og Clerk går alltid rett til nettet. Skriftene fra Google tas vare på, så appen ser lik ut uten nett.
- Under `npm run dev` er det ingen service worker.

## Considered Options

- **vite-plugin-pwa (Workbox).** Vanlig og velprøvd, men en avhengighet til for noe vi kan skrive på kort tid, og vi må likevel ha egne regler for de store filene i `public/`.
- **Siden fra nettet først.** Gir den nyeste versjonen straks, men henger når nettet er dårlig, og siden kan komme fra en annen versjon enn filene som ligger lagret.
- **Ta i bruk en ny versjon med en gang.** Enklere for brukeren, men laster siden inn på nytt midt i en økt.

## Consequences

- Første besøk laster ned rundt 20 MB i bakgrunnen, også for den som bare ser forsiden. Treneren trenger de samme filene uansett.
- Etter en ny versjon på openchesstools.com vises den gamle til siden lastes inn på nytt. Appen ser etter ny versjon hver gang den åpnes eller vises igjen.
- Innlogging krever nett. Uten nett virker appen som uten konto, og svarene venter i utboksen.
- PNG-ikonene lages fra SVG-ene med `node scripts/lag-ikoner.mjs` når merket endres.
