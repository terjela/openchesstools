---
status: accepted
---

# Engelske adresser, norske id-er

Adressene var norske (`/apningstrener`, `/vaktpost`, `/innstillinger`), mens appen finnes på norsk og engelsk og de fleste som søker etter sjakkverktøy, gjør det på engelsk. Nå er adressene på engelsk, uansett hvilket språk appen vises på:

| Gammel | Ny |
|---|---|
| `/apningstrener` | `/opening-trainer` |
| `/apningstrener/trofeer` | `/opening-trainer/trophies` |
| `/apningstrener/<åpning>/hvit`, `/sort` | `/opening-trainer/<åpning>/white`, `/black` |
| `/partianalyse` | `/game-analysis` |
| `/vaktpost` | `/blunder-check` |
| `/innstillinger` | `/settings` |
| `/personvern` | `/privacy` |

Adressene ligger i `src/ramme/adresser.ts`, og hvert verktøy har sin egen `sti` ved siden av `id` i `src/ramme/verktoy.tsx`. Id-en er norsk og endres ikke, for den er også nøkkelen til verktøyets data i sikkerhetskopiene og hos kontoen (`/api/data/apningstrener`). På samme måte er fargen `hvit` eller `sort` i dataene og `white` eller `black` bare i adressen.

## De gamle adressene sendes videre

`public/_redirects` sender de gamle adressene videre med 301, så bokmerker og lenker virker, og Google flytter det den har indeksert. Service workeren svarer på navigeringer uten å spørre nettet (ADR 0011), så appen sender også gamle adresser videre selv (`nyAdresse`). `_redirects` er regler for Cloudflare og står ikke på listen service workeren laster ned.

## Søk

Alle adressene sender den samme `index.html`. Uten noe mer så sidene like ut for Google, som da valgte én selv («Duplicate without user-selected canonical»). Nå setter appen for hver side:

- en canonical-lenke til siden på openchesstools.com, uten spørring og uten skråstrek til slutt, også fra forhåndsvisningene;
- en beskrivelse: verktøyets egen, ellers forsidens;
- `noindex` på innstillingene, trofehylla og sider som ikke finnes. Ukjente adresser får en side som sier at den ikke finnes, men fortsatt med status 200, for Cloudflare svarer med appen på alle adresser som ikke er filer.

`public/sitemap.xml` lister sidene som skal i søk, og `public/robots.txt` peker på den.
