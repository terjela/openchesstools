---
status: accepted
---

# Teorien hentes fra flere års elitepartier, og motstanderen følger den når nivået ikke har statistikk

Én måned med Lichess-partier holdt ikke til teori i sidevarianter. I Evans gambit avslått (4…Lb6 5.a4 a6) var det bare 36 partier med snitt over 2200 i stillingen, og linjen stoppet etter 6.a5 fordi motstanderen ikke hadde statistikk på noe nivå. Å senke grensene ga ett trekk til før det samme skjedde.

**Mesterpartiene** hentes derfor fra Lichess Elite Database: partier mellom spillere på 2500+ og 2300+, uten bullet, fra januar 2023 til november 2025, telt for seg. Teori endrer seg langsomt, så flere år kan slås sammen. Hvordan spillere på et **Nivå** spiller, hentes fortsatt fra én fersk måned (ADR 0001).

Når motstanderen ikke har pålitelig statistikk på valgt nivå, trekker systemet **Mottrekket** blant **Teorien** i stedet. **Linjen** slutter først når verken nivået eller teorien har noe å si.

## Considered Options

- **Lavere grense for at en stilling tas med.** Gir ett trekk til i sidevarianter og 3–4 ganger større filer.
- **Flere måneder fra hele arkivet.** Rundt 30 GB og 25 minutters opptelling per måned, og antallet partier faller fortsatt med en faktor 2–4 per halvtrekk.
- **Hele Elite-databasen fra 2020.** Dobbelt så mange filer (7,1 GB). Vi starter med 2023–2025 og utvider hvis teorien fortsatt er for tynn.

## Consequences

- Teorien er fortsatt nettsjakk, men fra sterkere spillere og langt flere partier enn før.
- Dypt i en linje kan motstanderen spille teori selv om ingen på brukerens nivå har vært der. Det er det beste gjettet vi har, men ikke nødvendigvis det brukeren møter.
- **Dekning** teller også stillingene motstanderen når via teorien, vektet etter mesterpartiene.
- Opptellingen av elitepartiene mellomlagres for seg, så en ny måned for nivåene krever ikke at de telles på nytt.
