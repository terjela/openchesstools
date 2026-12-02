---
status: accepted
---

# Stigene i åpningene mellomlagres i nettleseren

Kortene i oversikten viser hvor langt brukeren er kommet mot neste steg på **Stigen** i hver åpning. Å regne det ut krever stillingslageret på 16 MB (ADR 0008), og oversikten skal komme opp med en gang, også på mobil. Økta regner ut det samme etter hvert svar uansett.

Derfor lagres resultatet, milepælene med dekning og mestring, i `localStorage` for hver åpning og farge, sammen med et merke for hvilke svar og hvilket nivå det er regnet fra (`stigemerke` i `lager.ts`). Repetisjonene i en stilling avhenger bare av svarene med samme farge, så merket er nivået, antall svar med fargen og tidspunktet for det siste. Oversikten viser det som er lagret, og regner ut på nytt i bakgrunnen bare det som mangler eller har feil merke. Kommer brukeren rett fra en økt, er stillingslageret alt hentet.

## Considered Options

- **Regne ut alt hver gang oversikten åpnes**, som hylla gjør. Riktig, men henter og leser stillingslageret ved hver åpning, og kortene står uten fremgang til det er gjort.
- **Lagre stigene i fremdriften og synkronisere dem med kontoen.** De kan alltid regnes ut fra svarene, så det ville bare vært en kopi til å holde i takt.

## Consequences

- Mellomlagringen er ikke en del av **Fremdriften**: den følger ikke kontoen, kommer ikke med i sikkerhetskopien og slettes sammen med fremdriften. På en ny enhet regnes stigene ut første gang oversikten åpnes.
- Merket har et versjonsnummer (`STIGEVERSJON`) som økes når det som lagres, endres, så det gamle regnes ut på nytt.
- En ny versjon av åpningsdataene endrer ikke merket. Stigene kan da stå litt feil til neste svar med samme farge, eller til åpningen trenes eller hylla åpnes.
- Oversikten deler også ut steg brukeren alt har nådd, i det stille, når den regner ut stigene, som hylla gjør.
