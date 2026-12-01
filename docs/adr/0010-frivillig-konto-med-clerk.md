---
status: accepted
---

# Frivillig konto med Clerk, som synkroniserer en profil mellom enheter

Erstatter ADR 0002. Verktøykassen skal fortsatt virke helt uten innlogging, men den som vil, kan logge inn for å ha den samme fremdriften på flere enheter og for at den ikke skal gå tapt når nettleserdata slettes. Kontoen gir ingenting der brukere ser hverandre: ingen topplister, venner eller deling. Serveren lagrer bare hver kontos egne data og viser dem ikke til andre.

En **Konto** er alltid én person og hører til én **Profil** (ADR 0007). Man logger inn på profilen man står på, og den blir koblet til kontoen. De andre profilene i nettleseren forblir lokale, så barn uten konto og flere i samme nettleser virker som før. Barna i en familie kan ha egne kontoer.

Innloggingen kjøpes, den bygges ikke. Vi bruker Clerk, som gir innlogging med Google og med engangskode på e-post (ingen passord), sender e-postene, kobler innloggingsmåter med samme bekreftede e-post til samme konto, og har innloggingen på norsk. Gratisnivået holder langt over det prosjektet trenger. Auth0 ble vurdert fordi dataene kan ligge i EU, men er mer tungvint å sette opp. Lichess ble vurdert og valgt bort. Chess.com kan legges til senere; det krever at vi får innvilget en søknad om OAuth-tilgang.

Vi har ingen egen aldersflyt. Personvernerklæringen sier at barn under 13 år trenger samtykke fra foresatte. Det er et bevisst valg for å holde innloggingen enkel, ikke noe vi har glemt.

## Consequences

- Clerk lagrer e-postadressen og det Google gir (navn, bilde) hos et amerikansk selskap, under EU–US Data Privacy Framework. Vår egen server lagrer bare Clerks bruker-id og treningsdataene, ikke e-post eller navn. Profilnavnet blir lokalt.
- Workeren får serverkode og en database for treningsdataene. Den sjekker Clerks token og vet ellers ingenting om innlogging. Synkroniseringen er vår egen logikk; Clerk gjør den ikke.
- Lokal lagring er fortsatt der appen leser og skriver. All lagring går gjennom ett lagringslag per verktøy, som før, og det er der synkroniseringen kobles på.
- Fremdriften lagres fortsatt som hendelser med tidsstempel og unik id, slik at hendelser fra flere enheter kan slås sammen uten tap. Det som slettes, for eksempel når en åpning nullstilles, må også kunne nå de andre enhetene.
- Vi blir avhengige av Clerk. Flytter vi senere, må brukerne logge inn på nytt, men treningsdataene ligger hos oss og knyttes til en ny id.
- Eksport og import til fil blir værende, for dem som ikke logger inn.
- Når man logger inn på en profil, slås fremdriften i profilen sammen med den som ligger på kontoen, uten å spørre: alle svar og trofeer fra begge beholdes. Det er det man vil nesten hver gang. Logger noen inn på en annens profil, blandes fremdriften for godt; det kan ikke angres.
- Når man logger ut, fjernes profilens data fra nettleseren, etter at det som ikke er lastet opp ennå er sendt. Fremdriften ligger på kontoen og kommer tilbake ved neste innlogging. Er man uten nett og noe ikke er lastet opp, får man vite at det går tapt før man logger ut. På egen enhet trenger man aldri å logge ut, så utlogging er for delte og lånte maskiner, og der skal ingenting bli liggende.
