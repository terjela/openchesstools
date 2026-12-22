# Retningslinjer for design

Openchesstools skal ikke se ut som enhver annen app laget med en språkmodell. Det generiske uttrykket – Inter eller systemskrift, lilla toning på hvit bakgrunn, like kort i et rutenett, ensfarget grå bakgrunn – er det vi går bort fra. Alt som tegnes, skal se ut som det er laget for nettopp dette: sjakk, trening, og en norsk verktøykasse.

Det gjelder alle som endrer utseendet, også Claude. Det er lett å gli mot det vanlige og trygge. Gjør det ikke: velg noe som har karakter, og som passer her.

## Prinsippene

**Skrift.** Velg skrifter som er vakre og særegne, og som løfter siden. Ikke Inter, Roboto, Arial, Space Grotesk eller systemskrift. Færre er bedre: én skrift med tydelige vekter holder lenge. En skrift som bare finnes i én vekt, brukes i den vekten – ingen falsk fet (se `font-synthesis` i `src/index.css`).

**Farge og tema.** Hold deg til ett helhetlig uttrykk. Alle farger er CSS-variabler i `src/index.css`, ingen fargekoder strødd rundt i komponentene. Én dominerende farge med en skarp aksent er bedre enn en forsiktig palett der alt veier like mye. Hent gjerne inspirasjon fra kulturhistorie, trykksaker og editortemaer, ikke fra andre apper.

**Bevegelse.** Bruk animasjon der den betyr noe. Ett godt koreografert øyeblikk – siden som kommer til syne del for del (`animation-delay`) – gir mer glede enn mange små effekter overalt. Løs det i CSS der det går. All bevegelse skrus av med `prefers-reduced-motion`.

**Dybde.** Gi siden stemning med det som hører til uttrykket, ikke med toninger og skygger lagt på til slutt. Tekst står alltid på flater med god kontrast.

**Unngå** de slitte valgene: skriftene over, lilla toninger på hvitt, forutsigbare oppsett og komponenter som ser ut som et hvilket som helst designsystem.

## Uttrykket vi har valgt: Plakatveggen

Prinsippene over er retningen. Dette er hvordan de er brukt her, så nye deler passer inn i det som finnes. Vil man bytte uttrykk, bytter man det helt, ikke bit for bit.

Forbildet er turneringsplakaten: noen få trykkfarger, store flate former og store bokstaver. Hvert verktøy har sin egen plakat, og verktøykassen er veggen de henger på.

- **Trykkfargene.** Rødt, blekk, rosa og blått på hvitt (`--rod`, `--natt`, `--rosa`, `--bla`, `--hvit`). De er like i begge temaer, for plakatene er trykt. De brukes på plakatene og i logoen, ikke i skjemaer og økter.
- **Dempet, ikke skarpt.** Fargene er som trykk som har hengt en stund: teglrødt, gråblått og støvrosa, på varm hvit. Bruk aldri helt hvitt, helt sort eller fullt mettede farger. Teksten skal likevel ha en kontrast på minst 4,5 til 1.
- **Lyst og mørkt tema.** Om dagen er veggen nesten hvit. Om kvelden er den mørk som blekket, og plakatene lyser mot den.
- **Hva fargene betyr i verktøyene.** Grønt (`--aksent`) er riktig, og bare det. Rødt (`--feil`) er feil, gult (`--gul`, `--advarsel`) er tvilsomt eller utenfor teorien. Blått (`--fremhevet`) fremhever uten å si om noe er riktig eller galt. Det man kan trykke på, er blekk (`--handling`), og det som er valgt eller pekt på, er rosa (`--valgt`). En knapp er derfor aldri grønn eller rød, med mindre den sletter noe.
- **Former.** Alt er flatt og rettvinklet. Ingen runde hjørner, toninger, doble linjer eller fargede striper langs venstre side. Bare det som ligger over siden, som dialoger og arket på mobil, kaster skygge. Dommen over et trekk er en hel flate i fargen sin.
- **Skriften.** Familjen Grotesk til alt, i vekt 400 til 700. Titlene er store, i 700 og tett satt. Tall som sammenlignes, er like brede (`tabular-nums`). Ingen små titler i store bokstaver.
- **Brett og brikker.** Rosa og blå felt, og det siste trekket i laksefarge. Brikkene er våre egne (`src/brett/brikker.css`) og tegnet med de samme formene som på plakatene. Hvitt og sort som brikkefarger er faste og følger ikke temaet.
- **Bevegelse.** På forsiden går springeren et springertrekk inn på plassen sin, og plakatene henges opp én for én. Ellers er det rolig: brettet og treningen skal ikke forstyrres. Vaktposten er unntaket, for den er et spill: rammen blinker når alarmen går, et treff slår gnister fra ruta der straffen landet, og brettet rister når en bukk slipper forbi.
- **Belønningene.** Rekkefigurene er laget av tre og metall – buksbom, valnøtt, bronse, sølv og gull – i samme rekkefølge som gradene på trofeene. Materialene følger ikke temaet. Rekken vises også på et sjakkbrett med de siste 64 dagene, der dagene lyser i gull.
- **Økten på mobil.** På smale skjermer er økten en app på én skjerm (ADR 0014): ingen topp eller bunntekst, brettet fra kant til kant med vurderingsstolpen liggende over, og domkortet nederst der tommelen er.

### Et nytt verktøy

Toppen har ingen faner. Verktøyene finnes på plakatveggen og med Finn verktøy (ADR 0018), så det er plass til mange. Et nytt verktøy legges til i `src/ramme/verktoy.tsx` med:

- en **plakat**: et motiv av noen få flate former på 200×200 i `src/ramme/Plakat.tsx`, og bunnfargen rødt, blekk eller rosa. To plakater ved siden av hverandre bør ikke ha samme bunn. Motivet må kunne leses når det er 56 piksler bredt, for det står også i søket.
- en **fase**: før, under eller etter partiet.
- den neste ledige **ruten** på brettet. En rute flyttes aldri til et annet verktøy, for folk husker den.

Plakaten henger også øverst på startsiden til verktøyet (`Plakathode`), men ikke i økten. Et verktøy som er planlagt, får en plakat i bare strek og er ikke en lenke.

Skriftene hentes fra Google Fonts i `index.html`. Bytter man skrift, må personvernerklæringen fortsatt stemme (den nevner Google Fonts), og `sw.js` tar vare på skriftene så appen virker uten nett.
