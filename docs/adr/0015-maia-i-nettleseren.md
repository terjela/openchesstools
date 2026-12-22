---
status: accepted
---

# Maia-3 i nettleseren ved siden av Stockfish

**Partianalysen** skal vise hvilke feil i et parti som er rimelige å unngå på spillerens nivå. Stockfish sier hva som er best, men ikke hva et menneske på 1200 finner. Til det bruker vi Maia-3 (CSSLab, University of Toronto): en modell trent på Lichess-partier som gir sannsynligheten for hvert trekk i en stilling, gitt ratingen til begge spillerne. Den kjører i nettleseren, som Stockfish (ADR 0004), så verktøyet trenger ingen server og virker uten nett (ADR 0011).

- **Modellen er Maia-3 5M i fp16** (10,8 MB), som ONNX kjørt med onnxruntime-web (wasm, én tråd) i en egen worker. Den bruker rundt 50 ms per stilling på en vanlig PC, mot 100–300 ms for Stockfish på dybde 14. Et parti på 40 trekk er analysert på et halvt minutt, og det er Stockfish som tar tiden.
- **ONNX-filen er konvertert av andre** (`bqrio/maia3-onnx` på Hugging Face) fra de offisielle vektene. Vi har sammenlignet den med det offisielle sjekkpunktet (`UofTCSSLab/Maia3-5M`): alle vektene er like, bortsett fra hodet for tenketid, som ikke er med. `scripts/hent-maia.mjs` henter en fast revisjon og sjekker sha-256.
- **Kodingen av stillinger og trekk** er skrevet etter Python-koden i CSSLab/maia3 (`src/motor/maiakoding.ts`): brettet sett fra den som er i trekket, speilet når sort er i trekket, og et ordforråd på 4352 trekk.
- **Modellen ser bare stillingen**, ikke de siste trekkene. Den offisielle motoren kan bruke de åtte siste stillingene, men 5M-filen gjentar den nåværende. Det betyr lite, bortsett fra ved gjentatte stillinger.
- **Maia hentes først når partianalysen brukes**, ikke i bakgrunnen ved første besøk som de andre store filene. Da lagres den, og virker siden uten nett.

## Hvordan et trekk merkes

Et trekk er en feil når vinnersjansen etter Lichess sin formel faller minst 10 prosentpoeng mot det beste trekket. I en lik stilling er det rundt én bonde, som i åpningstreneren, men i et parti som allerede er vunnet eller tapt teller en bonde lite.

Stockfish vurderer de fem beste trekkene i hver stilling, det spilte trekket og opptil seks trekk som minst 5 % på nivået spiller ifølge Maia. Andelen på nivået som finner et trekk som holder, er summen av Maias andeler for de vurderte trekkene som ikke er feil:

- **Glipp**: trekket er en feil, og minst halvparten på nivået finner et trekk som holder.
- **Naturlig feil**: trekket er en feil, og de fleste på nivået gjør en feil.
- **Godt funnet**: trekket holder, og de fleste på nivået gjør en feil. Stillingen er da en **Felle**.

Grensene er satt før verktøyet er prøvd på mange partier, og må justeres etter hvert.

## Det beste trekket innen rekkevidde, ikke Stockfish sitt

Alle analyseverktøy viser Stockfish sitt beste trekk, men det er ofte et trekk ingen på spillerens nivå ville sett. Det viktigste i partianalysen er derfor det **Beste trekket innen rekkevidde**: det beste av trekkene minst 10 % på nivået spiller, når det holder. Stockfish sitt trekk står med, men dempet.

Når man står på et trekk, viser brettet stillingen der trekket ble spilt, ikke stillingen etter. Da står alt om valget på samme sted: trekkene innen rekkevidde som piler, grønne når de holder og røde når de er en **Feil**, og trekket som ble spilt i mørkeblått. Slik ser man hva man burde gjort uten å gå et trekk tilbake.

Hvert trekk innen rekkevidde står med Stockfish sin vurdering etter trekket, sett fra hvit som stolpen. Et trykk på trekket, eller et trekk gjort på brettet, starter en **Sidelinje**: motstanderen svarer med det trekket Maia mener er vanligst på motstanderens rating, og hver stilling i sidelinjen analyseres som stillingene i partiet. Svaret er det vanligste, ikke det beste, for spørsmålet er hvordan det ville gått mot en på nivået. Spiller man trekket fra partiet, går man bare et trekk frem.

## Lisens

Maia-3 er fri programvare under AGPL-3.0, både koden og vektene. Openchesstools er under GPL-3.0, og GPL-3.0 tillater uttrykkelig å kombinere med et verk under AGPL-3.0 (§ 13). Det AGPL krever av oss, er at kildekoden er tilgjengelig for dem som bruker nettstedet, og det er den, i det offentlige repoet. Verktøyet sier hvem som har laget Maia og under hvilken lisens.

## Considered Options

- **Maia-2** (MIT). Friere lisens, men dårligere til å forutsi trekk, og forfatterne anbefaler Maia-3 for nye prosjekter.
- **Maia-1** (GPL-3.0). Én modell per ratingtrinn fra 1100 til 1900, og den krever Lc0, som er tungt å få til i nettleseren.
- **Allie** (CMU). God til å forutsi trekk, men rundt ti ganger så stor som Maia-3 og bruker søk. Den passer på en server, ikke i nettleseren.
- **Større Maia-3-modeller** (23M og 79M). Litt mer treffsikre, men 46 og 156 MB i fp16. Den minste er god nok til å se forskjell på nivåene.
- **Konvertere vektene selv.** Krever PyTorch i byggingen. Når vektene er sjekket mot de offisielle og filen er låst med sha-256, gir det ingenting ekstra.

## Consequences

- Den som bruker partianalysen første gang, laster ned rundt 15 MB: modellen og kjøremotoren.
- Bygget henter modellen fra Hugging Face når den mangler, som åpningsdataene fra GitHub (README).
- Analysene lagres ikke (ADR 0002). De huskes bare mens siden er åpen.
- Maia er trent på Lichess-ratinger. Ratinger fra FIDE eller Chess.com passer omtrent, men ikke helt.
