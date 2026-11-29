# Sjakkverktøy

En verktøykasse med selvstendige verktøy for å bli bedre i sjakk. Laget for eget bruk, delt fritt med andre.

## Language

### Verktøykassen

**Verktøykasse**:
Hele samlingen av **Verktøy** sett under ett: det brukeren åpner, og som verktøyene bor i.
_Avoid_: Portal, plattform, app

**Verktøy**:
En selvstendig del av **Verktøykassen** som hjelper med én avgrenset måte å bli bedre i sjakk på. Et verktøy virker uten at noen av de andre finnes, og eier sine egne lagrede data for hver **Profil**.
_Avoid_: Modul, funksjon

**Ramme**:
Det som er felles rundt alle **Verktøy**: navigasjon, **Profiler**, innstillinger, tema og språk. Rammen vet ingenting om hva det enkelte verktøyet gjør.
_Avoid_: Skall, layout

**Profil**:
Én person som bruker **Verktøykassen** i denne nettleseren. Hver profil har sin egen fremdrift og sine egne valg i hvert **Verktøy**, og profilene ser ikke hverandres data. En profil er ikke en konto: den har ikke passord, og alle som bruker nettleseren kan bytte til den.
_Avoid_: Bruker, konto

**Brett**:
Sjakkbrettet slik brukeren ser og betjener det. Brettet er felles for alle **Verktøy**; verktøyet bestemmer hva som vises på det og hva et trekk betyr.

### Åpningstreneren

**Åpningstrener**:
Det første **Verktøyet**. Driller brukeren i en **Åpning** slik den faktisk spilles av mennesker, ikke i et repertoar brukeren selv har lagt inn.

**Åpning**:
En navngitt trekkfølge fra Lichess sin åpningsliste som ender i en bestemt **Startstilling**. Trekkene som definerer åpningen er gitt og regnes aldri som **Tvilsomme**.
_Avoid_: Repertoar, linje

**Åpningsnavn**:
Navnet på en **Stilling** etter Lichess sin åpningsliste: navnet på den siste stillingen på veien dit som har et navn. Listen har langt flere navn enn det finnes **Åpninger**, fordi de fleste variantene har for få partier til å trenes i. Åpningsnavnet viser hvor man er; **Åpningen** sier hva som trenes.
_Avoid_: Variantnavn, undernavn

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
Et parti mellom sterke spillere på Lichess, den ene minst 2500 og den andre minst 2300 i rating, samlet over flere år. Mesterpartiene er fasiten for brukerens egne trekk, og kan ikke velges som **Nivå**.
_Avoid_: Eliteparti, toppnivå

**Teori**:
Et trekk er teori når det spilles ofte nok i **Mesterpartier** i en **Stilling**. Brukerens trekk vurderes mot teori, ikke mot det som er **Vanlig** på brukerens nivå. Har mestere sjelden vært i stillingen, finnes det ingen teori der, og Stockfish avgjør alene.
_Avoid_: Bok, mestertrekk

**Vanlig**:
Et trekk er vanlig når det spilles ofte nok i en **Stilling** på valgt **Nivå** til at statistikken er pålitelig. Vanlig gjelder motstanderens trekk; brukerens trekk vurderes mot **Teori**.
_Avoid_: Typisk, populært

**Mottrekk**:
Trekket systemet gjør for motstanderen. Det trekkes tilfeldig blant de **Vanlige** trekkene, vektet etter hvor ofte de spilles. Har stillingen ikke pålitelig statistikk på valgt **Nivå**, trekkes det på samme måte blant **Teorien**.
_Avoid_: Svartrekk, datatrekk

**Opplåsing**:
At sjeldnere **Mottrekk** tas i bruk etter hvert som brukeren mestrer de vanligste.

**Økt**:
Én sammenhengende treningsrunde i én **Åpning** med én farge, fra én **Utgangsstilling**.

**Linje**:
Trekkfølgen fra **Utgangsstillingen** til motstanderen verken har pålitelig statistikk på valgt **Nivå** eller **Teori** å følge. En linje slutter aldri når brukeren er i trekket. En linje er noe som spilles, ikke noe som lagres eller gjentas.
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
Brukerens trekk er verken **Teori** eller godt ifølge Stockfish. Trekket tas tilbake og brukeren prøver igjen i samme **Stilling**; bare det første forsøket teller. **Stillingen** lagres og kommer tilbake til **Repetisjon**.
_Avoid_: Bukk, tabbe

**Ikke vurdert**:
Stockfish kunne ikke vurdere et trekk som ikke er **Teori**. Trekket står og spillet fortsetter, men det lagres ikke og teller verken som **Godkjent** eller **Feil**.

**Godkjent**:
Samlebetegnelse for **Riktig**, **Tvilsomt** og **Utenfor teorien**: alt som ikke er **Feil**. Finnes det flere godkjente trekk i en **Stilling**, er alle like gode svar.

**Bytte til teorien**:
At brukeren etter et **Godkjent** trekk velger et annet **Teori**-trekk og går videre med det i stedet. Det tilbys når trekket er **Utenfor teorien**, **Tvilsomt**, eller **Riktig** mens et annet teoritrekk er klart bedre ifølge Stockfish. Hvor ofte et teoritrekk spilles avgjør ikke dette: flere teoritrekk er ofte like gode. **Stillingen** kommer da tilbake til **Repetisjon** som om den var ny, med det nye trekket.

**Forklaring**:
Teksten fra Wikibooks som hører til en **Stilling**. Den vises først etter at brukeren har svart.
_Avoid_: Hint, teori

### Fremdrift

**Repetisjon**:
At en **Stilling** kommer tilbake etter et tidsrom som vokser når brukeren svarer **Godkjent** og nullstilles ved **Feil**.
_Avoid_: Spaced repetition, drill

**Dekning**:
Andelen av det motstandere faktisk spiller fra **Utgangsstillingen** i en **Åpning** som brukeren har vært gjennom, vektet etter hyppighet. Bare stillinger man havner i med trekkene brukeren selv spiller teller med; varianter etter trekk brukeren aldri spiller er ikke en del av dekningen.

**Mestring**:
Andelen av de dekkede **Stillingene** brukeren svarer **Godkjent** på når de kommer til **Repetisjon**, vektet etter hyppighet som **Dekning**. Dekning sier hvor mye man har sett; mestring sier hvor godt det sitter.
_Avoid_: Score, ferdighet

**Rekke**:
Antall dager på rad brukeren har trent.
_Avoid_: Streak
