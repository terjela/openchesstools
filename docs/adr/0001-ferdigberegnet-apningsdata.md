---
status: accepted
---

# Åpningsdata beregnes på forhånd fra Lichess sine arkivfiler

Åpningstreneren trenger å vite hvilke trekk som er vanlige i en stilling, per nivå. Lichess har et API for nettopp dette, men siden mars 2026 krever det innlogging med Lichess-konto, og Lichess har varslet videre innstramming av anonym bruk. Vi lager derfor dataene selv: et skript teller trekk i Lichess sine fritt lisensierte (CC0) partiarkiver og skriver én liten statisk fil per åpning. Samme skript legger ved forklaringsteksten fra Wikibooks. (Stockfish-vurderingene ble også lagt ved her, men kjører nå i nettleseren; se ADR 0004.) Treneren henter ingenting fra andre tjenester mens den kjører.

## Considered Options

- **Lichess sitt API direkte fra nettleseren.** Krever at hver bruker har og logger inn med Lichess-konto. Bryter med «ingen konto» og stenger ute barn uten konto.
- **Egen server som henter fra API-et med vår nøkkel og mellomlagrer.** Krever backend, sender alle brukeres oppslag gjennom én konto, og er den bruken Lichess prøver å begrense. Vilkårene for dette er ikke avklart.
- **Skript som går gjennom åpningstreet via API-et med egen nøkkel.** Reserveløsning hvis arkivfilene blir for tunge å håndtere. Vilkår for masseinnhenting er ikke avklart.

## Consequences

- Dataene er et øyeblikksbilde og blir bare ferskere når skriptet kjøres på nytt.
- Linjer slutter der dataene slutter. Første versjon bygger på én uke med partier, så sidelinjer og ytterkantene av nivåskalaen er tynne.
- ~~Stockfish i nettleseren trengs bare for trekk som ikke står i filene.~~ Erstattet av ADR 0004: all vurdering skjer i nettleseren.
- Wikibooks-teksten er CC BY-SA og må vises med kilde.
