---
status: accepted
---

# Språket velges i rammen, og åpningsnavnene oversettes bare der de vises

Verktøykassen finnes på norsk og engelsk. Språket gjelder hele verktøykassen i nettleseren, ikke den enkelte **Profilen**, og velges på innstillingssiden. Den som har brukt verktøykassen før det fantes språkvalg, beholder norsk; ellers velges språket etter nettleseren.

Åpningsnavnene kommer fra Lichess på engelsk og er nøkler i logikken: **Åpningsfamilien** er det som står før kolon, **Funn** og **Åpningsbilder** kjennes igjen på navnet, og navnene står i den ferdigberegnede dataen (ADR 0001). De beholdes derfor på engelsk overalt, og oversettes først når de vises. På norsk oversettes hvert ledd i navnet for seg. Vi bruker bare navn som er etablert i norske kilder, eller som er bygget av etablerte deler etter norsk skikk (Najdorf-varianten, Mottatt kongegambit). Et ledd uten slikt navn står på engelsk. Vi finner ikke på oversettelser.

## Consequences

- Teksten ligger i `src/sprak/`, én fil per språk med de samme feltene. `tekst` er ett objekt som fylles med det valgte språket, så rammen kan tegne alt på nytt ved et bytte uten at verktøyene må endres.
- Trekk vises med brikkebokstavene på språket (Sf3 eller Nf3). Felt der brukeren skriver trekk, godtar begge.
- Søk etter åpning treffer både det engelske og det norske navnet.
- Forklaringene fra Wikibooks er på engelsk uansett språk.
