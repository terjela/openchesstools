---
status: accepted
---

# Alle stillingene ligger i én felles fil, ikke én fil per åpning

Åpningene overlapper. Evans gambit ligger inni italiensk, og sjeldne åpninger som 1.Sh3 fører over i nesten alt annet. Med én fil per åpning lå samme stilling i snitt 27 ganger: 5,1 millioner stillinger og 813 MB, mens det bare finnes 188 000 forskjellige. Én felles fil med alle stillingene er 32 MB (7 MB komprimert). Appen laster den én gang, og den deles av alle åpningene. (Filen er senere blitt en komprimert binærfil, se ADR 0008.) Åpningslisten ligger for seg og sier bare hvor hver åpning starter.

Hvilke stillinger som hører til en åpning, avgjøres fortsatt av hva som kan nås fra startstillingen. Reglene for å ta med en stilling avhenger bare av stillingen selv, så resultatet blir det samme som med egne filer.

## Considered Options

- **Én kompakt fil per åpning.** Enklest å laste, men 25 ganger større til sammen, og de bredeste åpningene ble 30 MB hver.
- **Stillingene delt i biter etter hash, lastet ved behov.** Mindre første lasting, men selv en smal åpning berører de fleste bitene, og fremdriften må gå gjennom hele treet.

## Consequences

- Første åpning tar lengre tid å laste (7 MB; 16,5 MB etter ADR 0005 og 0008). Deretter er alle åpningene klare.
- Stillingene pakkes ut først når de brukes, så minnebruken holder seg nede også på mobil.
