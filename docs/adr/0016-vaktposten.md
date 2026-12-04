---
status: accepted
---

# Vaktposten: å legge merke til, ikke å løse

Begynnere klarer oppgavene, men overser det samme i sine egne partier. En taktikkoppgave sier at det finnes noe å finne, og da er det vanskeligste allerede gjort. I et parti er de fleste stillingene helt vanlige, og ingen sier fra når det plutselig står noe på spill. **Vaktposten** trener nettopp det: å legge merke til en bukk mens partiet går, uten noe hint om at noe er der.

Et parti spilles trekk for trekk, og brukeren går videre selv (**Manuelt**) eller lar hver stilling stå i et fast tempo (1,5, 3 eller 7,5 sekunder per trekk). Brukeren slår alarm når en av sidene gjør en **Bukk**, og viser hvorfor med trekket som straffer den. Først da får brukeren vite om det var en bukk. Går en bukk forbi uten alarm, stopper partiet og viser den.

## Partiene spilles av Maia

Begge sider spiller som Maia-3 (ADR 0015) på brukerens rating. Trekket trekkes tilfeldig etter Maias andeler, bare blant trekk minst 1 % spiller, så partiene får feilene mennesker på nivået gjør, og blir aldri like. Partiet lages og vurderes noen halvtrekk foran det brukeren ser, så det ikke må vente. Det slutter ved matt, patt eller remis, når den ene siden har hatt minst 97 % vinnersjanse i seks stillinger på rad, eller etter 140 halvtrekk.

Ekte partier fra Lichess ville vært mer ekte, men krever at partiene hentes og vurderes et sted. Det kan komme senere.

## Når en stilling er kritisk

En stilling er **kritisk** rett etter en **Bukk**: motstanderens trekk var en **Feil** (vinnersjansen til den som spilte det, falt minst 10 prosentpoeng, som i partianalysen), og den kan straffes konkret. Stockfish sitt beste trekk setter matt, eller vinner minst en bonde i hovedlinjen, og gevinsten står seg etter svaret. Å slå tilbake i et avbytte regnes ikke som å vinne noe. Et trekk som holder, må også være **innen rekkevidde**: det man ikke kunne funnet på nivået, er ikke noe man burde sett.

Først var en stilling kritisk når minst 30 % av spillerne på ratingen gikk feil i den, uansett hva det forrige trekket var. Da skulle brukeren stoppe *før* feilen, og avgjøre om mange på nivået ville gått feil. Det står ikke på brettet. Etter 1.d4 Sf6 2.Sf3 e6 3.Sc3 Lb4 4.Ld2 0-0 5.a3 Ld6 6.e3 b6 7.Le2 Lb7 8.0-0 Sc6 9.Sb5 De7 10.Sxd6 Dxd6 11.Lb5 Se7 12.De2 a6 var stillingen kritisk fordi 36 % spiller 13.Lb4?, der 13…c5 vinner en brikke, mens en løper i slag i andre stillinger ikke var det. Like brett ga stopp i én stilling og ikke i en annen, og det brukeren egentlig skulle se (…c5), kom bare på brettet om Lb4 ble spilt. Nå er det trekket som ble spilt, som avgjør, og alt som skal sees, står på brettet. Hvor mange på nivået som ville gjort det samme, betyr ingenting for hva som teller; ratingen avgjør hvilke bukker partiet får.

Målt på åtte partier mellom Maia på 1200 og 1600 (729 halvtrekk) var 13 % av trekkene en feil og 6 % en bukk, men det varierer mye fra parti til parti (4–9 %): rundt tre til fem bukker i et parti på 60 halvtrekk. Å stoppe etter hvert trekk gir dermed en presisjon på rundt 6 %, og under 20 % selv med det beste svaret hver gang (se bonusen under), langt under kravet på stigen. I to av tre bukker finner minst halvparten på nivået straffen; det er ofte en brikke som henger, og det er nettopp det som overses mens partiet går.

## Utfallene

En alarm etter en bukk er et **Treff** om brukeren finner straffen, et trekk som holder, og **Sett** om ikke. En bukk uten alarm er en **Bom**. En alarm etter et trekk som ikke er en bukk, men minst en **Liten feil** (vinnersjansen faller minst 5 prosentpoeng, Lichess sin grense for en unøyaktighet), gir en **Bonus** når brukeren straffer den: trekket beholder minst halvparten av det feilen ga. Bonusen er et riktig stopp og teller i presisjonen, men ikke i årvåkenheten, for en liten feil som går forbi, er ingen bom. Andre alarmer er **Falske alarmer**: etter et trekk som ikke var en liten feil (1.e4 mot 1.d4 er langt under), eller der brukeren ikke straffet feilen.

Grensen for en liten feil er målt på fire partier (394 stillinger): vinnersjansen falt minst 5 prosentpoeng etter 18 % av trekkene, mot 9 % for en feil og 4 % for en bukk. Med 3 prosentpoeng ville det vært 26 %, og med 2 prosentpoeng 35 %; forskjeller så små avhenger mer av søkedybden enn av noe brukeren kan se på brettet. Med 5 prosentpoeng får selv den som stopper etter hvert trekk og alltid finner det beste svaret, en presisjon under 20 %. **Årvåkenheten** er andelen av bukkene brukeren stoppet etter, og **Presisjonen** andelen av alarmene som var riktige.

Ser brukeren etter et stopp at det ikke var noe likevel, kan alarmen trekkes tilbake uten å spille et trekk, og partiet går videre. Den teller fortsatt, ellers kunne man stoppet overalt uten å betale for det: som falsk alarm, eller som sett hvis det var en bukk. I det siste tilfellet var stoppet riktig, så det ville vært galt å kalle det falsk, og brukeren får se straffen.

## Manuelt, og tiden tas i stedet

Først gikk partiet alltid videre av seg selv, og stigen gjorde tempoet raskere for hver grad. Nedtellingen stresset mer enn den lærte bort: brukeren rakk ikke å se på stillingen, og det var tempoet, ikke blikket, som avgjorde. Nå går brukeren videre selv, og vaktposten tar i stedet **Tid til bukken**: hvor lenge stillingen etter en bukk sto før alarmen. Det måler det samme som tempoet skulle, hvor fort brukeren ser bukken, uten å ta fra brukeren tiden til å se. Fordi brukeren ikke vet hvilken stilling som kommer etter en bukk, lønner det seg ikke å gå fort forbi de andre og sakte gjennom den.

Stigen går alltid manuelt, og gradene stiller krav til tiden i stedet for tempoet: ingen på bronse, under 10 sekunder på sølv, og under 5 på gull og krone. Tiden er medianen over de siste partiene, så én lang pause ikke ødelegger. Et treff på høyst 5 sekunder gir en **Tidsbonus**, et merke som ikke endrer tallene. Nedtelling kan fortsatt skrus på når brukeren velger selv.

Alarmknappen heter «Bukk!» når brukeren går videre selv, for da er det ingenting som stopper. Med nedtelling heter den «Stopp», for der stopper den partiet.

## Brettet snus ikke

Brukeren velger hvilken farge som står nederst, og ser partiet derfra. Alarmen gjelder begge sider, så brukeren må også se når sin egen side overser en trussel, og hva motstanderen da kan gjøre, fra sin egen side av brettet, slik som i et ekte parti.

## Vurderingen vises ikke mens partiet går

Vurderingsstolpen og pilene ville avslørt at noe har skjedd. Stockfish sin vurdering og trekkene innen rekkevidde vises først etter alarmen eller bommen.

## Considered Options

- **Bare Stockfish:** kritisk når få trekk holder. Da blir hvert tilbakeslag i et avbytte kritisk. Maia skiller det opplagte fra det man overser.
- **Kritisk når mange på nivået går feil** (brukt først, se over). Fanget trusler og fallgruver før de skjedde, men krevde at brukeren gjettet hva andre ville gjort, og ga ulike svar på like stillinger. Et forsøk på å kreve at noe konkret sto på spill (en sjanse, en trussel funnet med et nulltrekk, eller en fallgruve), fjernet de posisjonelle stillingene, men ikke gjettingen.
- **Stopp når noe står på spill, også før noen har gjort en feil.** Konsekvent, men da blir hver brikke i slag et stopp, også de alle flytter. En trussel teller nå når den blir oversett: da er det en bukk.
- **Ekte partier fra Lichess.** Mer ekte, men krever nedlasting og vurdering et sted. Kan komme senere.
- **Klokke for hele partiet** (til ett parti på stigen). Måler det samme, men straffer brukeren for å se godt på de vanlige stillingene, som er det vi vil at brukeren skal gjøre.
- **Poeng for fart.** En poengsum med mer for raske treff var mulig, men ville blandet fart og presisjon i ett tall. Tidsbonusen er et merke, og tiden er et eget krav på stigen.

## Consequences

- Det første partiet venter til Maia er lastet ned (rundt 15 MB, som i partianalysen).
- Hvordan det gikk, lagres i **Vaktboka**, som en del av **Fremdriften** som følger kontoen (ADR 0010, 0012): én rad per parti med rating, tempo, grad på stigen og utfallet og tiden til stopp i hver kritisk stilling, og valgene som én rad. Det er lite data, så det ligger i localStorage med en utboks til kontoen, i stedet for i IndexedDB som i åpningstreneren.
- Vaktboka viser **Årvåkenheten**, **Presisjonen** og hvor ofte brukeren fant straffen etter et stopp, så det aldri lønner seg å stoppe overalt.
- Vaktposten har én **Stige** som justerer ratingen og tidskravet selv. Den regnes ut av partiene i vaktboka hver gang, i stedet for å lagres, så den følger kontoen og sikkerhetskopien uten egen synkronisering, og to enheter kan ikke få hver sin stige. Et parti som ikke passer trinnet stigen står på (for eksempel spilt på en annen enhet før synkroniseringen), hoppes over. Kravet ser på de siste partiene på trinnet, ikke alle, så en dårlig start kan tas igjen. Det krever både årvåkenhet og presisjon, så det lønner seg ikke å stoppe overalt for å komme opp. Brukeren kan fortsatt velge rating og tempo selv; de partiene flytter ikke stigen. Partier spilt på stigen før den gikk manuelt, telles ikke av den, så stigen begynner på nytt, men de teller fortsatt i vaktboka.
- Avsløringen viser bukken, Stockfish sin linje til gevinsten står seg også etter svaret, hva den vinner, og hvor stor andel på nivået som finner straffen. Bukken og linjen kan spilles av på brettet. Hovedlinjen er derfor med i `Linje` fra Stockfish.
- Om trekket før var en feil, sees av vurderingene av stillingen før og etter, som regnes ut uansett. Partiet koster ikke flere søk enn før.
- Partier fra før bukkene telles ikke, for tallene i dem måler noe annet. De ligger fortsatt i vaktboka og i sikkerhetskopien, men uten `regel: 2` (se `REGEL` i `lager.ts`). Stigen og vaktboka begynner derfor på nytt.
- Bestemt, men ikke laget ennå: **Rekken** blir felles for alle verktøyene.
- Det som partianalysen og vaktposten deler (feilgrensen og trekkene innen rekkevidde), ligger i `src/motor/rekkevidde.ts`, og trekkhjelperne i `src/brett/trekk.ts`, så verktøyene ikke er avhengige av hverandre.
