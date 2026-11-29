---
status: accepted
---

# Stockfish kjører i nettleseren, ikke i byggeskriptet

Alle vurderinger av brukerens trekk gjøres av Stockfish i nettleseren mens brukeren trener. Åpningsdataene inneholder bare statistikk. Dette erstatter delen av ADR 0001 der byggeskriptet la ved en Stockfish-vurdering av hvert trekk.

Vi valgte dette fordi vurderingene var den tyngste delen av byggingen: timer med søk for hundretusenvis av stillinger, de fleste av dem stillinger ingen bruker kommer til. I nettleseren tar et søk etter de fem beste trekkene på dybde 14 rundt 0,1–0,3 sekunder på en vanlig PC. Søket starter så snart det er brukerens tur, så det er som regel ferdig før brukeren har trukket.

## Considered Options

- **Vurderinger i dataene, som før.** Raskt og likt for alle, men gjør byggingen flere timer lengre og filene større. Søket var også grunnere (dybde 10) enn i nettleseren.
- **Lagre vurderingene i nettleseren.** Gir samme svar hver gang, men lagrer noe som ikke er fremdrift (ADR 0002). Vurderingene huskes derfor bare mens siden er åpen.

## Consequences

- Treneren avhenger av at Stockfish virker på enheten. Gjør den ikke det, godkjennes teori som riktig, og andre trekk står uten vurdering og lagres ikke. De regnes aldri som feil.
- Et trekk på grensen for «dårlig» kan få ulik vurdering fra gang til gang, fordi søket ikke blir helt likt hver gang.
- Svake mobiler bruker mer tid og strøm per trekk.
