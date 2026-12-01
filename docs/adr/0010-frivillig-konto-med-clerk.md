---
status: accepted
---

# Frivillig konto med Clerk, som synkroniserer fremdriften mellom enheter

Erstatter ADR 0002. Verktøykassen skal fortsatt virke helt uten innlogging, men den som vil, kan logge inn for å ha den samme fremdriften på flere enheter og for at den ikke skal gå tapt når nettleserdata slettes. Kontoen gir ingenting der brukere ser hverandre: ingen topplister, venner eller deling. Serveren lagrer bare hver kontos egne data og viser dem ikke til andre.

En **Konto** er alltid én person. Profilene og koblingen mellom profil og konto er erstattet av ADR 0012: nå er det én **Fremdrift** per nettleser, og den er kontoens når nettleseren er logget inn. Avsnittet under beskriver ordningen slik den var da kontoene kom. En konto hørte til én **Profil** (ADR 0007). Man logger inn på profilen man står på, og den blir koblet til kontoen. De andre profilene i nettleseren forblir lokale, så barn uten konto og flere i samme nettleser virker som før. Barna i en familie kan ha egne kontoer.

Innloggingen kjøpes, den bygges ikke. Vi bruker Clerk, som gir innlogging med Google og med engangskode på e-post (ingen passord), sender e-postene, kobler innloggingsmåter med samme bekreftede e-post til samme konto, og har innloggingen på norsk. Gratisnivået holder langt over det prosjektet trenger. Auth0 ble vurdert fordi dataene kan ligge i EU, men er mer tungvint å sette opp. Lichess ble vurdert og valgt bort. Chess.com kan legges til senere; det krever at vi får innvilget en søknad om OAuth-tilgang.

Vi har ingen egen aldersflyt. Personvernerklæringen sier at barn under 13 år trenger samtykke fra foresatte. Det er et bevisst valg for å holde innloggingen enkel, ikke noe vi har glemt.

## Consequences

- Clerk lagrer e-postadressen og det Google gir (navn, bilde) hos et amerikansk selskap, under EU–US Data Privacy Framework. Vår egen server lagrer bare Clerks bruker-id og treningsdataene, ikke e-post eller navn. Profilnavnet blir lokalt.
- Workeren får serverkode og en database for treningsdataene. Den sjekker Clerks token og vet ellers ingenting om innlogging. Synkroniseringen er vår egen logikk; Clerk gjør den ikke.
- Serveren vet ikke hva verktøyene lagrer. Den har rader med id, tidspunkt og data, i samlinger hos hvert verktøy, for hver konto. Hvert verktøy bestemmer selv hva som skal i hvilken samling, så et nytt verktøy trenger ingen endringer på serveren.
- Forhåndsvisningene av andre grener bruker den samme databasen som openchesstools.com. Testnøklene og nøklene for produksjon hos Clerk gir forskjellige kontoer, så dataene blandes ikke.
- All lagring går fortsatt gjennom ett lagringslag per verktøy. Det er der serveren, kopien og utboksen kobles på, så resten av verktøyet ikke vet om profilen er koblet til en konto.
- Fremdriften lagres fortsatt som hendelser med tidsstempel og unik id, slik at svar fra flere enheter kan slås sammen uten tap, og et svar som sendes to ganger bare lagres én gang.
- For en profil som er koblet til en konto, er serveren fasit. Den lokale lagringen er en kopi av det som ligger på serveren, pluss en **utboks** med svar som ikke er sendt ennå. Når appen åpnes, byttes kopien ut med det serveren har. Svar lagres lokalt og legges i utboksen, som sendes fortløpende, så treningen fortsetter når nettet faller ut. En enhet sender bare det som ligger i utboksen, aldri hele kopien.
- Sletting av fremdrift går rett til serveren og krever nett; uten nett kan man ikke slette. De andre enhetene får slettingen neste gang de henter fra serveren. Svar som en enhet uten nett lagret før slettingen og sender etterpå, blir ikke slettet. Det er sjeldent nok til at vi godtar det, og det sparer oss for slettemerker.
- Av valgene synkroniseres bare de som hører til personen: **Nivå** og om **Belønninger** vises. Lyd, å skrive trekk og sist valgte farge hører til enheten og blir der. Profilnavnet og språket (ADR 0009) blir også på enheten.
- Når man logger inn på en profil, slås fremdriften i profilen sammen med den som ligger på kontoen, uten å spørre: alle svar og trofeer fra begge beholdes. Det er det man vil nesten hver gang. Logger noen inn på en annens profil, blandes fremdriften for godt; det kan ikke angres.
- (Ikke lenger aktuelt etter ADR 0012, der det bare er én fremdrift.) Bare én profil per nettleser kan være koblet til en innlogget konto om gangen, fordi gratisplanen hos Clerk har én innlogging per nettleser. Vil en annen logge inn i samme nettleser, må den som er innlogget logge ut først. De andre profilene virker som før, lokalt. Clerk Pro gir flere innlogginger samtidig; bytter vi dit, kan hver profil få sin egen, uten at modellen endres.
- Innloggingen hos Clerk varer i 7 dager på gratisplanen. Når den går ut, er det ikke det samme som å logge ut: profilen, kopien og utboksen blir liggende, man kan trene videre, og appen ber om ny innlogging for å synkronisere.
- Når man logger ut, fjernes profilens data fra nettleseren, etter at det som ikke er lastet opp ennå er sendt. Fremdriften ligger på kontoen og kommer tilbake ved neste innlogging. Er man uten nett og noe ikke er lastet opp, får man vite at det går tapt før man logger ut. På egen enhet trenger man aldri å logge ut, så utlogging er for delte og lånte maskiner, og der skal ingenting bli liggende.
- Brukeren kan slette kontoen selv i appen. Da slettes brukeren hos Clerk og treningsdataene på serveren. Kopien på enheten der man sletter, blir en vanlig lokal profil, så man kan gå tilbake til å være uten konto uten å miste noe. Vil man ha bort alt, sletter man profilen også.
- Eksport og import til fil blir værende, for dem som ikke logger inn.
- Vi blir avhengige av Clerk. Flytter vi senere, må brukerne logge inn på nytt, men treningsdataene ligger hos oss og knyttes til en ny id.
