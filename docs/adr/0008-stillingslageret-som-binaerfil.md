---
status: accepted
---

# Stillingslageret er en komprimert binærfil, ikke JSON

Med mesterpartiene fra 2020 (ADR 0005) økte lageret fra 413 000 til 1 013 000 stillinger. Som JSON ble det 137 MB (22 MB komprimert), og nettleseren brukte rundt 360 MB minne på det fordi hver stilling ble egne objekter og tekster. Det er for mye for svakere mobiler.

Stillingene ligger derfor i én binærfil, `stillinger.bin`, med formatet beskrevet i `src/verktoy/apningstrener/stillingslager.ts`. Både byggeskriptet og appen bruker den filen, så formatet bare finnes ett sted. Kort fortalt:

- Hver stilling har en nøkkel laget av EPD-en, ikke selve EPD-en. Nøkkelen er 52 bit: de øverste 20 sier hvilken bøtte stillingen ligger i, og bare antallet per bøtte og en rest på 32 bit lagres.
- Hvert trekk lagres som fra- og til-felt (2 byte), med bare de tallene som ikke er null, som varint. SAN lages når stillingen pakkes ut.
- Filen er gzip-komprimert selv, så den er like liten uansett om serveren komprimerer. Har serveren pakket den ut, brukes den som den er.
- Forklaringene fra Wikibooks ligger i `tekster.json`.

Resultat med 1 013 000 stillinger: 16,5 MB å laste ned og rundt 30 MB i minnet. JSON brukte 22 MB og 360 MB. Innlastingen tar under 0,1 sekund på en vanlig PC. En stilling pakkes ut først når den slås opp.

## Considered Options

- **Beholde JSON.** Enklest, men minnebruken vokser med antall stillinger, og den var allerede stor.
- **Hele nøkler på 64 bit.** Tar 8 byte per stilling som ikke lar seg komprimere, 40 % av filen. Med bøttene er et falskt treff på en stilling som ikke finnes, fortsatt svært usannsynlig (rundt 2 · 10⁻¹⁰ per oppslag). To stillinger med samme nøkkel stopper byggingen.
- **Dele lageret i biter som lastes ved behov.** Valgt bort av samme grunn som i ADR 0006.

## Consequences

- Formatet har et versjonsmerke (`SJS3`). Endres formatet, må byggeskriptet kjøres på nytt, og appen sier fra om den får en fil med ukjent format.
- Lagres trekk som felt i stedet for SAN, blir samme trekk skrevet på to måter én oppføring. Partiene skriver noen ganger `Nge2` der springeren på c3 er bundet, mens appen skriver `Ne2`. Før ble det to trekk med hver sine tall, og brukerens `Ne2` traff bare det ene.
- Formatet antar little endian. Det gjelder alle maskiner appen er laget for, og appen sier fra hvis ikke.
