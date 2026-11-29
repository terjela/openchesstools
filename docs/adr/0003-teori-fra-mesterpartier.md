---
status: accepted
---

# Brukerens trekk vurderes mot mesterpartier, motstanderens trekk hentes fra brukerens nivå

Åpningstreneren bruker to ulike grunnlag. **Mottrekkene** trekkes fra partier på nivået brukeren har valgt, fordi det er de trekkene brukeren faktisk møter. Brukerens egne trekk vurderes mot **Mesterpartier** (2200+ i snitt), fordi det mestere spiller er nærmest teorien. Tidligere ble begge hentet fra brukerens nivå, og da ble trekk som er vanlige blant svake spillere regnet som riktige, mens gode teoritrekk på lavt nivå ble avvist som uvanlige.

~~Mesterpartiene telles i samme opptelling av Lichess sitt arkiv som nivåene. Vi bruker ikke en egen kilde.~~ Erstattet av ADR 0005: mesterpartiene hentes fra Lichess Elite Database over flere år.

## Considered Options

- **Lichess sin mesterdatabase (partier over brettet), hentet fra API-et i nettleseren.** Den beste fasiten, og den delen av API-et er åpen uten innlogging (sjekket november 2026). Valgt bort fordi treneren da avhenger av en tjeneste Lichess har varslet at de vil stramme inn, og fordi vi vil at all statistikk kommer fra samme kilde og virker uten nett.
- **Lichess Elite Database (2400+ mot 2200+).** Egen nedlasting med egne vilkår, og sterkere spillere enn vi trenger. (Valgt senere, se ADR 0005.)
- **Det sterkeste valgbare nivået (2000+).** Ikke sterkt nok til å regnes som teori.

## Consequences

- Mesterpartiene på Lichess er mest lyn- og hurtigsjakk, så teorien er nettsjakk-teori.
- En **Linje** slutter bare når motstanderen ikke har pålitelig statistikk (utvidet i ADR 0005: heller ikke teori). På brukerens tur finnes det alltid en vurdering: teorien, eller Stockfish alene når mestere sjelden har vært i stillingen.
- Et trekk tas med i dataene når det er vanlig på et nivå *eller* er teori, så sjeldne teoritrekk ikke forsvinner.
