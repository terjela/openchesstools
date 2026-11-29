---
status: accepted
---

# Teorien hentes fra flere års elitepartier, og motstanderen følger den når nivået ikke har statistikk

Én måned med Lichess-partier holdt ikke til teori i sidevarianter. I Evans gambit avslått (4…Lb6 5.a4 a6) var det bare 36 partier med snitt over 2200 i stillingen, og linjen stoppet etter 6.a5 fordi motstanderen ikke hadde statistikk på noe nivå. Å senke grensene ga ett trekk til før det samme skjedde.

**Mesterpartiene** hentes derfor fra Lichess Elite Database: partier mellom spillere på 2500+ og 2300+ (2400+ og 2200+ før desember 2021), uten bullet, fra juni 2020 til november 2025, telt for seg. Teori endrer seg langsomt, så flere år kan slås sammen. Hvordan spillere på et **Nivå** spiller, hentes fortsatt fra én fersk måned (ADR 0001).

Når motstanderen ikke har pålitelig statistikk på valgt nivå, trekker systemet **Mottrekket** blant **Teorien** i stedet. **Linjen** slutter først når verken nivået eller teorien har noe å si.

## Considered Options

- **Lavere grense for at en stilling tas med.** Gir ett trekk til i sidevarianter og 3–4 ganger større filer.
- **Flere måneder fra hele arkivet.** Rundt 30 GB og 25 minutters opptelling per måned, og antallet partier faller fortsatt med en faktor 2–4 per halvtrekk.
- **Bare 2023–2025.** Det første valget, 9,9 millioner partier. Teorien var fortsatt tynn i sidevarianter: i Evans gambit avslått var det 70 partier etter 6.a5, og linjen stoppet etter 7…Sf6. Med hele databasen fra 2020 (26,3 millioner partier) er det 188 partier etter 6.a5, linjen går videre etter 7…Sf6, og det er 2,5 ganger så mange stillinger med teori, 2–3 ganger så mange fra halvtrekk 10 og utover. Lageret ble da så stort at det fikk et eget format (ADR 0008).

## Consequences

- Teorien er fortsatt nettsjakk, men fra sterkere spillere og langt flere partier enn før.
- Dypt i en linje kan motstanderen spille teori selv om ingen på brukerens nivå har vært der. Det er det beste gjettet vi har, men ikke nødvendigvis det brukeren møter.
- **Dekning** teller også stillingene motstanderen når via teorien, vektet etter mesterpartiene.
- Opptellingen av elitepartiene mellomlagres for seg, så en ny måned for nivåene krever ikke at de telles på nytt.
