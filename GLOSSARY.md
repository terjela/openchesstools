# Openchesstools

En verktøykasse med selvstendige verktøy for å bli bedre i sjakk. Laget for eget bruk, delt fritt med andre.

## Language

### Verktøykassen

**Verktøykasse**:
Hele samlingen av **Verktøy** sett under ett: det brukeren åpner, og som verktøyene bor i.
_Avoid_: Portal, plattform, app

**Verktøy**:
En selvstendig del av **Verktøykassen** som hjelper med én avgrenset måte å bli bedre i sjakk på. Et verktøy virker uten at noen av de andre finnes, og eier sine egne lagrede data i **Fremdriften**.
_Avoid_: Modul, funksjon

**Ramme**:
Det som er felles rundt alle **Verktøy**: navigasjon, innlogging, innstillinger, tema og språk. Rammen vet ingenting om hva det enkelte verktøyet gjør.
_Avoid_: Skall, layout

**Fremdrift**:
Alt **Verktøyene** har lagret om treningen, med valgene som hører til: svar, trofeer og valg. Det finnes én fremdrift i hver nettleser. Uten innlogging ligger den bare der. Er nettleseren logget inn på en **Konto**, er fremdriften kontoens, og nettleseren har en kopi av den.
_Avoid_: Profil, data, lagring

**Konto**:
Én person som har logget inn, slik at **Fremdriften** følger personen mellom enheter og er tatt vare på utenfor nettleseren. Kontoen er frivillig: alt virker uten. Logger man inn i en nettleser der man har trent uten konto, slås fremdriften der sammen med kontoens. Logger man ut, fjernes kontoens fremdrift fra nettleseren. Ingen andre ser noe fra kontoen.
_Avoid_: Bruker, profil, innlogging

**Innloggingsmåte**:
Det en **Konto** logges inn med: Google eller engangskode på e-post. En konto kan ha flere, og innloggingsmåter med den samme bekreftede e-postadressen hører til samme konto.
_Avoid_: Leverandør, provider

**Brett**:
Sjakkbrettet slik brukeren ser og betjener det. Brettet er felles for alle **Verktøy**; verktøyet bestemmer hva som vises på det og hva et trekk betyr.

### Åpningstreneren

**Åpningstrener**:
Det første **Verktøyet**. Driller brukeren i en **Åpning** slik den faktisk spilles av mennesker, ikke i et repertoar brukeren selv har lagt inn.

**Åpning**:
En navngitt trekkfølge fra Lichess sin åpningsliste som ender i en bestemt **Startstilling**. Trekkene som definerer åpningen er gitt og regnes aldri som **Tvilsomme**.
_Avoid_: Repertoar, linje

**Åpningsnavn**:
Navnet på en **Stilling** etter Lichess sin åpningsliste: navnet på den siste stillingen på veien dit som har et navn. Listen har langt flere navn enn det finnes **Åpninger**, fordi de fleste variantene har for få partier til å trenes i. Åpningsnavnet viser hvor man er; **Åpningen** sier hva som trenes. Navnet er alltid det engelske fra Lichess; på norsk vises etablerte norske navn der de finnes (Spansk åpning for Ruy Lopez).
_Avoid_: Variantnavn, undernavn

**Åpningsfamilie**:
Første del av **Åpningsnavnet**, før kolon: «Italian Game» for både Italian Game og Italian Game: Evans Gambit Declined. **Åpningene** vises samlet under familien sin, både i listen og i det brukeren har trent.
_Avoid_: Hovedåpning, hovedlinje, gruppe

**Startstilling**:
**Stillingen** der en **Åpning** er definert ferdig. Avvik før startstillingen hører til en annen åpning.

**Utgangsstilling**:
**Stillingen** en **Økt** begynner i: **Åpningens** **Startstilling**, eller en senere **Stilling** brukeren har satt opp selv ved å spille trekkene på **Brettet**. En oppsatt utgangsstilling hører til den dypeste **Åpningen** hvis **Startstilling** ligger på veien dit, og trekkene frem til den er gitt, som trekkene i åpningen.
_Avoid_: Egen posisjon, oppstilling

**Stilling**:
Brikkenes plassering og hvem som er i trekket. En stilling der brukeren er i trekket er enheten som gjentas; den samme stillingen er den samme uansett hvilken trekkfølge som førte dit.
_Avoid_: Kort, posisjon

**Nivå**:
Ratingbåndet **Mottrekkene** hentes fra. Brukeren velger nivå, og **Vanlig** betyr alltid «vanlig på dette nivået». Nivået påvirker ikke hvordan brukerens egne trekk vurderes; det gjør **Teori**.
_Avoid_: Vanskelighetsgrad, styrke

**Mesterparti**:
Et parti mellom sterke spillere på Lichess, den ene minst 2500 og den andre minst 2300 i rating (2400 og 2200 før desember 2021), samlet over flere år. Mesterpartiene er fasiten for brukerens egne trekk, og kan ikke velges som **Nivå**.
_Avoid_: Eliteparti, toppnivå

**Teori**:
Et trekk er teori når det spilles ofte nok i **Mesterpartier** i en **Stilling**. Brukerens trekk vurderes mot teori, ikke mot det som er **Vanlig** på brukerens nivå. Har mestere sjelden vært i stillingen, finnes det ingen teori der, og Stockfish avgjør alene.
_Avoid_: Bok, mestertrekk

**Vanlig**:
Et trekk er vanlig når det spilles ofte nok i en **Stilling** på valgt **Nivå** til at statistikken er pålitelig. Vanlig gjelder motstanderens trekk; brukerens trekk vurderes mot **Teori**.
_Avoid_: Typisk, populært

**Mottrekk**:
Trekket systemet gjør for motstanderen. Det trekkes tilfeldig blant de **Vanlige** trekkene, vektet etter hvor ofte de spilles og hvor mye brukeren har igjen å øve på bak hvert av dem: nye og forfalte **Stillinger** teller fullt, de som ikke sitter ennå litt, de som sitter ikke. Er det ingenting igjen å øve på bak noen av dem, teller bare hvor ofte de spilles. Har stillingen ikke pålitelig statistikk på valgt **Nivå**, trekkes det på samme måte blant **Teorien**.
_Avoid_: Svartrekk, datatrekk

**Tabbe**:
Et **Mottrekk** som taper mye ifølge Stockfish, minst rundt to bønder mot det beste. Vanlige tabber som brukeren har igjen å øve på, spilles oftere enn på **Nivået** og uten å vente på **Opplåsing**, så brukeren lærer å straffe dem. Brukeren får vite at trekket var en tabbe først etter å ha svart.
_Avoid_: Bukk, blunder, felle

**Opplåsing**:
At sjeldnere **Mottrekk** tas i bruk etter hvert som brukeren mestrer de vanligste. Det skjer først når **Linjene** går så dypt dataene rekker, så de vanligste linjene sitter før de sjeldne kommer. **Tabber** venter ikke på opplåsing.

**Dybde**:
Hvor mange av brukerens egne trekk fra **Utgangsstillingen** en **Linje** går i en **Åpning** med én farge. Dybden begynner lavt og øker for alle linjene når **Dekning** og **Mestring** innenfor den er høy nok, så de første trekkene sitter før det går dypere. En linje brukeren kan, går likevel dypere med en gang: har brukeren svart riktig uten hjelp tre ganger på rad i hver av sine stillinger på linjen, går akkurat den to trekk til. Det krever ikke at stillingene sitter i **Repetisjonen**, bare at brukeren har klart dem i det siste.
_Avoid_: Lengde, nivå

**Økt**:
Én sammenhengende treningsrunde i én **Åpning** med én farge, fra én **Utgangsstilling**.

**Linje**:
Trekkfølgen fra **Utgangsstillingen** til motstanderen verken har pålitelig statistikk på valgt **Nivå** eller **Teori** å følge, eller brukeren har nådd **Dybden**. En linje slutter aldri når brukeren er i trekket. En linje er noe som spilles, ikke noe som lagres eller gjentas. Motstanderen styrer mot det brukeren har igjen å øve på: nye stillinger og stillinger som har forfalt til **Repetisjon**. Er det ingenting igjen, går det dit brukeren har vært for lengst siden, så linjene går på omgang.
_Avoid_: Variant

### Vurdering av brukerens trekk

**Riktig**:
Brukerens trekk er **Teori** og ikke dårlig ifølge Stockfish.

**Tvilsomt**:
Brukerens trekk er **Teori**, men dårlig ifølge Stockfish. Det godkjennes med en merknad. Skrives `?!`.
_Avoid_: Dubious, usikkert, risikabelt

**Utenfor teorien**:
Brukerens trekk er ikke **Teori**, men heller ikke dårlig ifølge Stockfish. Det godkjennes, og brukeren får vite hva teorien er, eller at det ikke finnes teori i stillingen.
_Avoid_: Utenfor boka

**Feil**:
Brukerens trekk er verken **Teori** eller godt ifølge Stockfish. Trekket tas tilbake, og brukeren prøver igjen i samme **Stilling** eller **Bytter til teorien**; bare det første forsøket teller. **Stillingen** lagres og kommer tilbake til **Repetisjon**.
_Avoid_: Bukk, tabbe

**Ikke vurdert**:
Stockfish kunne ikke vurdere et trekk som ikke er **Teori**. Trekket står og spillet fortsetter, men det lagres ikke og teller verken som **Godkjent** eller **Feil**.

**Godkjent**:
Samlebetegnelse for **Riktig**, **Tvilsomt** og **Utenfor teorien**: alt som ikke er **Feil**. Finnes det flere godkjente trekk i en **Stilling**, er alle like gode svar.

**Straff**:
Et **Riktig** svar eller et svar **Utenfor teorien**, uten **Hint**, rett etter en **Tabbe**, som beholder minst halvparten av det tabben tapte. Bare det første forsøket i **Stillingen** kan være en straff.
_Avoid_: Motstøt, refutasjon

**Avvik**:
Et **Godkjent** trekk som ikke er den beste **Teorien**: **Utenfor teorien** i en stilling med teori, **Tvilsomt**, eller **Riktig** der Stockfish mener et annet teoritrekk er klart bedre. Brukeren ser det tydelig, med teorien å vurdere i stedet, men trekket er lov og teller like mye. I trekklisten skrives alle avvik `?!`. Spilte brukeren det samme trekket sist i stillingen, er det et bevisst valg, og avviket nevnes bare kort.

**Gå tilbake**:
At brukeren går tilbake til en tidligere **Stilling** på **Linjen** der brukeren var i trekket, for å prøve et annet trekk. Trekkene etter den tas bort, og motstanderen svarer på nytt. Har brukeren allerede svart i en stilling på linjen, teller ikke et nytt svar der; stillinger brukeren havner i for første gang teller som vanlig. Man kan ikke gå tilbake forbi stillingen linjen begynte i.
_Avoid_: Angre, ta tilbake

**Bytte til teorien**:
At brukeren etter et svar velger et annet trekk fra **Teorien**, eller fra de gode trekkene Stockfish fant der det ikke finnes teori, og går videre med det i stedet for sitt eget. Det kan gjøres etter alle svar, også **Feil**. **Stillingen** kommer da tilbake til **Repetisjon** som om den var ny, med det nye trekket.

**Hint**:
At brukeren før svaret får markert brikken som skal flyttes, for det mest spilte trekket i **Teorien**, eller der det ikke finnes teori, det første av de gode trekkene Stockfish finner. Et **Godkjent** svar med hint gir ikke full uttelling: **Stillingen** går ett trinn ned i **Repetisjonen** i stedet for opp.

**Vist svar**:
At brukeren etter et **Hint** får se selve trekket. Svaret teller som om brukeren ikke husket det: **Stillingen** begynner på nytt i **Repetisjonen**, som etter **Feil**.

**Forklaring**:
Teksten fra Wikibooks som hører til en **Stilling**. Den vises først etter at brukeren har svart.
_Avoid_: Hint, teori

### Fremdrift

**Repetisjon**:
At en **Stilling** kommer tilbake etter et tidsrom som vokser når brukeren svarer **Godkjent** og nullstilles ved **Feil** eller **Vist svar**. Med **Hint** krymper tidsrommet ett trinn. En stilling som er nullstilt, kommer ikke tilbake etter en bestemt tid, men senere i samme økt, når brukeren har svart på noen andre stillinger i **Åpningen**, eller i neste økt. Klarer brukeren den da, kommer den igjen dagen etter, og så stadig sjeldnere. Har brukeren bommet på en stilling flere ganger, blir tidsrommene kortere, men aldri under én dag. Et **Godkjent** svar før stillingen har kommet tilbake endrer ikke tidsrommet: bare et svar etter at tidsrommet er ute viser at stillingen sitter over tid.
_Avoid_: Spaced repetition, drill

**Dekning**:
Andelen av det motstandere faktisk spiller fra **Utgangsstillingen** i en **Åpning** som brukeren har vært gjennom, vektet etter hyppighet. Bare stillinger man havner i med trekkene brukeren selv spiller, og som ligger innenfor **Dybden**, teller med; varianter etter trekk brukeren aldri spiller er ikke en del av dekningen. Trekket brukeren spiller i en stilling er det som sist ble **Godkjent** der, så får brukeren et annet trekk godkjent, regnes dekningen videre langs det, og den kan falle selv om de gamle svarene står.

**Mestring**:
Andelen av de dekkede **Stillingene** brukeren svarer **Godkjent** på når de kommer til **Repetisjon**, vektet etter hyppighet som **Dekning**. Dekning sier hvor mye man har sett; mestring sier hvor godt det sitter.
_Avoid_: Score, ferdighet

**Rekke**:
Antall dager på rad brukeren har trent. En dag teller når brukeren har svart nok til at det er en liten treningsinnsats, ikke bare ett trekk. Et hull i rekken dekkes av en **Fridag** om brukeren har en. Den lengste rekken brukeren har hatt, består som rekord selv om rekken ryker. Om kvelden er rekken på spill når dagen ikke teller ennå og ingen **Fridag** kan dekke den.
_Avoid_: Streak

**Fridag**:
En dag uten trening som ikke bryter **Rekken**. Fridager tjenes opp ved å holde rekken gående, kan bare spares i et lite antall, og brukes av seg selv når en dag mangler.
_Avoid_: Frys, streak freeze

**Kombo**:
Antall **Godkjente** svar på rad uten **Hint** i en **Økt**. Komboen fortsetter fra **Linje** til linje, begynner på nytt ved **Feil**, hint eller **Vist svar**, og er borte når økten forlates.
_Avoid_: Streak, rekke

**Belønninger**:
Alt som er der for at det skal være gøy å trene, og som ikke endrer hva som trenes eller hvordan svar vurderes: figuren som viser **Rekken**, **Fridager**, **Trofeer**, **Kombo** og feiringer. Belønningene kan skrus av, og valget følger **Kontoen**. Da vises de ikke, men ingenting går tapt: rekken telles og trofeer vinnes som før.
_Avoid_: Gamification, spillifisering

**Trofé**:
En varig utmerkelse brukeren vinner ved å klare noe bestemt. Et trofé som er vunnet, mistes aldri, heller ikke om **Dekning** eller **Mestring** senere faller under det som krevdes.
_Avoid_: Merke, badge, premie

**Stige**:
Stegene brukeren tar i en **Åpning** med én farge, og hvert steg er et **Trofé**. Det første er at åpningen er kartlagt: **Dekningen** er minst 80 % med startdybden og de vanligste **Mottrekkene**. Det krever ikke **Mestring**, så det kan nås samme dag. Deretter ett steg hver gang **Dybden** øker for alle linjene, ett for hvert trinn av **Opplåsing**, og det siste når alt er låst opp og sitter. Disse krever at dekning og mestring begge er minst 80 %. Stegene har grader: bronse for kartlagt og første gang dybden øker, sølv når den øker igjen, gull for opplåsingen og krone for det siste. Hvor langt brukeren er kommet mot neste steg, er snittet av dekning og mestring, hver regnet bare opp til 80 %; før åpningen er kartlagt, er det bare dekningen. Det vises fra første svar, så brukeren ser fremgang lenge før det første steget. Er neste steg nesten nådd, står åpningen først i kortet sitt.
_Avoid_: Level, nivå

**Linjekart**:
Stillingene som teller i **Dekning** og **Mestring**, tegnet som ringer rundt **Utgangsstillingen**: én ring for hvert av brukerens trekk, og hver **Stilling** så stor som hvor ofte motstanderne fører brukeren dit. Fargen viser om stillingen er sett og om den sitter, og ringene bak **Dybden** viser hvor linjene går når neste steg på **Stigen** er nådd.
_Avoid_: Tre, diagram

**Åpningsbilde**:
Et **Trofé** som viser en figur for en **Åpningsfamilie**. Det vinnes når nok **Stillinger** i familien sitter i **Repetisjonen** (har nådd samme trinn som **Mestring** regner som sittende), uansett farge og hvilken **Åpning** i den. Det tar altså minst to dager, så det kan ikke vinnes i én økt. Bare de mest spilte familiene har et åpningsbilde. Stigen i hver åpning bruker det samme bildet. På kortet for familien i oversikten kommer bildet frem bit for bit, én bit for hver stilling som sitter.
_Avoid_: Maskot, figur

**Funn**:
Et **Trofé** for å ha oppdaget en åpning eller variant med et navn det er verdt å samle på. Det vinnes første gang brukeren får et svar **Godkjent** i en **Stilling** som har det **Åpningsnavnet**, eller med et trekk som fører til det, uansett hvilken **Åpning** som trenes. Navnet trenger ikke være en åpning man kan trene i.
_Avoid_: Samlekort, oppdagelse

### Partianalysen

**Partianalyse**:
Et **Verktøy** som går gjennom et parti brukeren limer inn, trekk for trekk, og skiller feilene som er rimelige å unngå på spillernes nivå fra dem nesten alle på nivået gjør. Stockfish sier hva som er best; Maia sier hva mennesker på nivået spiller (ADR 0015). Ingenting lagres.
_Avoid_: Spillanalyse, gjennomgang

**Rating**:
Tallet som sier hvor sterk hver av spillerne i partiet er. Den hentes fra partiet og kan endres, og den avgjør hva som regnes som vanlig for hver spiller. Maia er trent på Lichess-rating.
_Avoid_: Nivå (det er ratingbåndet i **Åpningstreneren**), Elo

**Feil** (i partianalysen):
Et trekk som får vinnersjansen til å falle minst 10 prosentpoeng mot det beste trekket ifølge Stockfish. I en lik stilling er det rundt én bonde.
_Avoid_: Bukk, blunder

**Glipp**:
En **Feil** der minst halvparten av spillerne på samme **Rating** finner et trekk som holder. Det er feilene det lønner seg å lære av. Skrives `?`.
_Avoid_: Tabbe (det er motstanderens feil i **Åpningstreneren**), bukk

**Naturlig feil**:
En **Feil** som de fleste spillere på samme **Rating** også gjør. Den vises, men regnes ikke som noe spilleren burde ha sett. Skrives `(?)`.
_Avoid_: Unnskyldt feil, unøyaktighet

**Felle**:
En stilling der de fleste spillere på **Ratingen** til den som er i trekket gjør en **Feil**. Den som går i fellen, får en **Naturlig feil**; den som unngår den, et **Godt funnet**.
_Avoid_: Tabbe

**Godt funnet**:
Et trekk som ikke er en **Feil**, i en **Felle**. Skrives `!`.
_Avoid_: Brilliant, utmerket

**Innen rekkevidde**:
Et trekk minst 10 % av spillerne på **Ratingen** til den som er i trekket spiller i stillingen. Det vanligste trekket er alltid innen rekkevidde.
_Avoid_: Kandidattrekk, realistisk

**Beste trekk innen rekkevidde**:
Det trekket **Innen rekkevidde** som taper minst ifølge Stockfish, når det ikke er en **Feil**. Det er det partianalysen viser som det man burde spilt; Stockfish sitt beste trekk vises også, men dempet. Holder ingen av trekkene innen rekkevidde, finnes det ikke.
_Avoid_: Menneskelig beste trekk, anbefalt trekk

**Sidelinje**:
Trekk brukeren prøver i partianalysen i stedet for det som ble spilt, fra en stilling i partiet. Motstanderen svarer med det vanligste trekket på sin **Rating**, så man ser hvordan det kunne gått. Sidelinjer lagres ikke.
_Avoid_: Variant, utforskning

### Vaktposten

**Vaktpost**:
Et **Verktøy** der et parti mellom to spillere på samme **Rating** spilles trekk for trekk foran brukeren, i et fast tempo. Brukeren slår **Alarm** når en av sidene står i en **Kritisk stilling**, og viser trekket. Partiet spilles av Maia (ADR 0016), og hvordan det gikk, lagres i **Vaktboka**. Brettet snus ikke: brukeren ser fra én farge og må også se motstanderens trusler.
_Avoid_: Taktikktrener, oppgaver

**Kritisk stilling**:
En stilling der minst 30 % av spillerne på **Ratingen** gjør en **Feil**, et trekk som holder er **Innen rekkevidde**, og noe konkret står på spill: materiell eller matt. Den er en **Sjanse**, en **Trussel** eller en **Fallgruve**. En stilling der nesten alle finner trekket, som et vanlig tilbakeslag, er ikke kritisk, og heller ikke en der forskjellen bare er posisjonell.
_Avoid_: Taktisk stilling, øyeblikk, felle (det er når de fleste går feil)

**Alarm**:
At brukeren stopper partiet i stillingen på brettet. Brukeren spiller da et trekk for den som er i trekket, og får først etterpå vite om stillingen var kritisk. Ser brukeren at det ikke var noe likevel, kan alarmen trekkes tilbake uten å spille noe, og partiet går videre. Den teller likevel: som **Falsk alarm**, eller som **Sett** hvis stillingen var kritisk.
_Avoid_: Pause

**Treff**:
En **Alarm** i en **Kritisk stilling** der brukeren fant et trekk som holder. Står alle trekk til å tape materiell i Stockfish sin hovedlinje, er det å holde å tape minst mulig, og det sies rett ut.

**Sett**:
En **Alarm** i en **Kritisk stilling** der trekket brukeren spilte, ikke holder, eller der brukeren trakk alarmen tilbake. Brukeren så at det var noe, men fant det ikke.

**Bom**:
En **Kritisk stilling** som gikk forbi uten **Alarm**. Partiet stopper, og brukeren kan prøve å finne trekket eller se svaret; bommen står uansett.
_Avoid_: Glipp (det er en feil i partianalysen)

**Lett**:
En **Alarm** der noe sto på spill, men stillingen ikke var kritisk, fordi de fleste på nivået finner det, som når en brikke står i slag og alle flytter den. Noe står på spill etter samme regel som for en **Kritisk stilling**: det er en **Sjanse**, en **Trussel** eller en **Fallgruve**, bare uten at mange nok går feil. En lett alarm er riktig og teller i **Presisjonen**, men ikke i **Årvåkenheten**. Den gjør at det aldri koster noe å stoppe for en ekte trussel, så brukeren kan følge én regel: stopp når noe står på spill.
_Avoid_: Enkel, grei alarm

**Falsk alarm**:
En **Alarm** der ingenting sto på spill, også når trekket brukeren spilte holder, og også når alarmen ble trukket tilbake. En alarm i en stilling som ikke er kritisk, men der noe står på spill, er **Lett**, ikke falsk.

**Årvåkenhet**:
Andelen av de **Kritiske stillingene** i partiet der brukeren slo **Alarm**: **Treff** og **Sett** delt på alle de kritiske. **Falske alarmer** teller ikke med, men vises ved siden av.
_Avoid_: Score, treffprosent

**Presisjon**:
Andelen av **Alarmene** som var riktige: **Treff**, **Sett** og **Lett** delt på alle alarmene, også de som ble trukket tilbake. Årvåkenhet og presisjon hører sammen: stopper man overalt, faller presisjonen, og stopper man aldri, faller årvåkenheten.
_Avoid_: Nøyaktighet, treffsikkerhet

**Sjanse**:
En **Kritisk stilling** der det er noe å vinne: det beste trekket vinner materiell eller setter matt. Å slå tilbake i et avbytte regnes ikke som å vinne noe.
_Avoid_: Mulighet, taktikk

**Trussel**:
En **Kritisk stilling** der motstanderen truer med å vinne materiell eller sette matt: står den som er i trekket over, gjør motstanderen det, og det koster en **Feil**. Begynnere overser oftere truslene enn sjansene, så de telles hver for seg. Når stillingen vises etterpå, vises også hva motstanderen truer med: trekket Stockfish ville spilt for motstanderen om den som er i trekket sto over, når det koster minst like mye som en **Feil** å la det skje.
_Avoid_: Fare

**Fallgruve**:
En **Kritisk stilling** der ingenting er å vinne og ingen truer noe, men et vanlig trekk på nivået er en **Feil** som taper materiell eller går i matt.
_Avoid_: Felle (det er når de fleste går feil, i partianalysen)

**Vaktbok**:
Partiene brukeren har sett i vaktposten, med **Årvåkenhet**, **Presisjon** og **Sjanser** og **Trusler** hver for seg, både samlet for de siste partiene og parti for parti. Et parti lagres når det er slutt, eller når brukeren går fra det etter at noe har skjedd. Vaktboka er en del av **Fremdriften** og følger **Kontoen**.
_Avoid_: Historikk, statistikk

**Stige (i vaktposten)**:
**Ratingen** og tempoet brukeren øver på, som vaktposten justerer selv. Hver rating har fire **Grader**: bronse i rolig tempo, sølv i vanlig, gull i raskt og krone i raskt med strengere krav. En grad vinnes når **Årvåkenheten** og **Presisjonen** begge er minst 60 % (75 % for kronen) i de siste partiene på trinnet, med minst 3 partier og 8 **Kritiske stillinger**. Kronen flytter stigen 100 opp, til bronse på neste rating. Er årvåkenheten under 30 %, går stigen ett trinn ned: en grad, eller 100 ned fra bronse. Stigen lagres ikke, men regnes ut av partiene i **Vaktboka** som er spilt på den; partier der brukeren valgte rating og tempo selv, flytter den ikke. Ikke det samme som **Stigen** i en **Åpning**.
_Avoid_: Nivå, level, rangering

**Grad (i vaktposten)**:
Et trinn på **Stigen** i vaktposten: bronse, sølv, gull eller krone på en **Rating**. En grad som er vunnet, mistes ikke, selv om stigen senere går ned.
