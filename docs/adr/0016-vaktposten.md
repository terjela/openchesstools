---
status: accepted
---

# Vaktposten: å legge merke til, ikke å løse

Begynnere klarer oppgavene, men overser det samme i sine egne partier. En taktikkoppgave sier at det finnes noe å finne, og da er det vanskeligste allerede gjort. I et parti er de fleste stillingene helt vanlige, og ingen sier fra når det plutselig står noe på spill. **Vaktposten** trener nettopp det: å legge merke til at en stilling er kritisk mens partiet går, uten noe hint om at noe er der.

Et parti spilles trekk for trekk i et fast tempo (1,5, 3 eller 5 sekunder per trekk). Brukeren trykker Stopp når en av sidene har en sjanse eller en trussel å svare på, og spiller trekket. Først da får brukeren vite om stillingen var kritisk. Går en kritisk stilling forbi uten alarm, stopper partiet og viser den.

## Partiene spilles av Maia

Begge sider spiller som Maia-3 (ADR 0015) på brukerens rating. Trekket trekkes tilfeldig etter Maias andeler, bare blant trekk minst 1 % spiller, så partiene får feilene mennesker på nivået gjør, og blir aldri like. Partiet lages og vurderes noen halvtrekk foran det brukeren ser, så det ikke må vente. Det slutter ved matt, patt eller remis, når den ene siden har hatt minst 97 % vinnersjanse i seks stillinger på rad, eller etter 140 halvtrekk.

Ekte partier fra Lichess ville vært mer ekte, men krever at partiene hentes og vurderes et sted. Det kan komme senere.

## Når en stilling er kritisk

En stilling er **kritisk** når minst 30 % av spillerne på ratingen spiller et trekk som er en **Feil** (vinnersjansen faller minst 10 prosentpoeng, som i partianalysen), og et trekk som holder er **innen rekkevidde**. Det samme målet dekker både en sjanse (motstanderen har gjort en feil, og mange på nivået lar den gå) og en trussel (mange på nivået overser den). Vanlige tilbakeslag og opplagte slag er ikke kritiske, fordi nesten alle finner dem. Stillinger der ingen på nivået finner noe som holder, regnes ikke heller: det man ikke kunne funnet, er ikke noe man burde sett.

Grensen er målt på fire partier mellom Maia på 1200 (201 stillinger): med 25 % var 13 % av stillingene kritiske, rundt sju per parti; med 30 % er det 10 %, rundt fem per parti. Med 25 % kom de kritiske stillingene ofte mange på rad i partier som alt var avgjort, så 30 % ble valgt. Grensen må justeres når verktøyet er prøvd mer.

## Utfallene

En alarm i en kritisk stilling er et **Treff** om trekket holder, og **Sett** om det ikke gjør det. En kritisk stilling uten alarm er en **Bom**, og en alarm i en stilling som ikke er kritisk, er en **Falsk alarm**. **Årvåkenheten** er andelen av de kritiske stillingene brukeren stoppet i.

Ser brukeren etter et stopp at det ikke var noe likevel, kan alarmen trekkes tilbake uten å spille et trekk, og partiet går videre. Den teller fortsatt, ellers kunne man stoppet overalt uten å betale for det: som falsk alarm, eller som sett hvis stillingen var kritisk. I det siste tilfellet var stoppet riktig, så det ville vært galt å kalle det falsk, og brukeren får se hva som var der.

## Brettet snus ikke

Brukeren velger hvilken farge som står nederst, og ser partiet derfra. Alarmen gjelder begge sider, så brukeren må også se motstanderens trusler fra sin egen side av brettet, slik som i et ekte parti.

## Vurderingen vises ikke mens partiet går

Vurderingsstolpen og pilene ville avslørt at noe har skjedd. Stockfish sin vurdering og trekkene innen rekkevidde vises først etter alarmen eller bommen.

## Considered Options

- **Bare Stockfish:** kritisk når få trekk holder. Da blir hvert tilbakeslag i et avbytte kritisk. Maia skiller det opplagte fra det man overser.
- **Kritisk etter en feil fra motstanderen.** Fanger sjanser, men ikke trusler, og en feil som består i å la en sjanse gå, gir en stilling der ingenting må gjøres.
- **Ekte partier fra Lichess.** Mer ekte, men krever nedlasting og vurdering et sted. Kan komme senere.

## Consequences

- Det første partiet venter til Maia er lastet ned (rundt 15 MB, som i partianalysen).
- Hvordan det gikk, lagres i **Vaktboka**, som en del av **Fremdriften** som følger kontoen (ADR 0010, 0012): én rad per parti med rating, tempo og utfallet i hver kritisk stilling, og valgene som én rad. Det er lite data, så det ligger i localStorage med en utboks til kontoen, i stedet for i IndexedDB som i åpningstreneren.
- Hver kritisk stilling er en **Sjanse**, en **Trussel** eller en **Fallgruve** (se under), og de telles hver for seg. Vaktboka viser dem sammen med **Presisjonen**, andelen av alarmene som var riktige, så det aldri lønner seg å stoppe overalt.
- Vaktposten har én **Stige** som justerer rating og tempo selv. Den regnes ut av partiene i vaktboka hver gang, i stedet for å lagres, så den følger kontoen og sikkerhetskopien uten egen synkronisering, og to enheter kan ikke få hver sin stige. Et parti som ikke passer trinnet stigen står på (for eksempel spilt på en annen enhet før synkroniseringen), hoppes over. Kravet ser på de siste partiene på trinnet, ikke alle, så en dårlig start kan tas igjen. Det krever både årvåkenhet og presisjon, så det lønner seg ikke å stoppe overalt for å komme opp. Brukeren kan fortsatt velge rating og tempo selv; de partiene flytter ikke stigen.
- Ved en **Trussel** viser avsløringen hva motstanderen truer med, som en blå pil: Stockfish søker stillingen med motstanderen i trekket (et nulltrekk, ikke når man står i sjakk). Søket gjøres først når stillingen avsløres, så partiet ikke koster dobbelt så mye å vurdere. Trusselen vises bare når det å stå over er en **Feil**, og trusselen vinner materiell eller setter matt.
- Taper selv det beste trekket materiell i Stockfish sin hovedlinje (minst en bonde, og tapet står seg etter svaret), sier avsløringen at noe går tapt uansett, og at å holde her er å tape minst mulig. Hovedlinjen er derfor med i `Linje` fra Stockfish.
- En alarm i en stilling som ikke er kritisk, men der noe står på spill, er **Lett**, ikke falsk: riktig i presisjonen, men uten å telle i årvåkenheten. Uten den var det tilfeldig for brukeren om en brikke i slag var noe å stoppe for: om stillingen er kritisk, avgjøres av hvor mange på nivået som går feil, så samme slags trussel ga en bom i én stilling og en falsk alarm i en annen. «På spill» krever materiell eller matt (en trussel som vinner minst en bonde, eller en feil fra motstanderen som kan straffes med det), ellers ble også stille, posisjonelle trekk regnet med. Målt i nettleseren gir det å stoppe i hver stilling en presisjon på 38–44 % (13–31 % før), godt under kravet på stigen. Er stillingen ikke kritisk, søker Stockfish nulltrekket først når brukeren slår alarm.
- En kritisk stilling må være konkret: materiell eller matt må stå på spill, som en **Sjanse** (det beste trekket vinner noe), en **Trussel** (motstanderen truer med å vinne noe, funnet med et nulltrekk) eller en **Fallgruve** (et vanlig feiltrekk taper noe). Før var trussel bare det som ikke var en sjanse, så stillinger der ingen truet noe, ble kalt trusler, og posisjonelle forskjeller (som 5. d4 mot d3) ble kritiske selv om de er så små at de avhenger av søkedybden. Målt over 415 halvtrekk på 1200 og 1600 faller 19 % av stillingene der mange går feil, bort; 10 % av stillingene er kritiske, omtrent 6 i et parti på 60 halvtrekk. Av dem var 40 % sjanser, 49 % trusler og 12 % fallgruver. Nulltrekket søkes når partiet lages, men bare i stillingene der mange går feil. Lett bruker samme regel.
- Bestemt, men ikke laget ennå: **Rekken** blir felles for alle verktøyene.
- Det som partianalysen og vaktposten deler (feilgrensen og trekkene innen rekkevidde), ligger i `src/motor/rekkevidde.ts`, og trekkhjelperne i `src/brett/trekk.ts`, så verktøyene ikke er avhengige av hverandre.
