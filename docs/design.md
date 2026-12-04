# Retningslinjer for design

Openchesstools skal ikke se ut som enhver annen app laget med en språkmodell. Det generiske uttrykket – Inter eller systemskrift, lilla toning på hvit bakgrunn, like kort i et rutenett, ensfarget grå bakgrunn – er det vi går bort fra. Alt som tegnes, skal se ut som det er laget for nettopp dette: sjakk, trening, og en norsk verktøykasse.

Det gjelder alle som endrer utseendet, også Claude. Det er lett å gli mot det vanlige og trygge. Gjør det ikke: velg noe som har karakter, og som passer her.

## Prinsippene

**Skrift.** Velg skrifter som er vakre og særegne, og som løfter siden. Ikke Inter, Roboto, Arial, Space Grotesk eller systemskrift. Én skrift til overskrifter, én til brødtekst og én til notasjon er nok. En skrift som bare finnes i én vekt, brukes i den vekten – ingen falsk fet (se `font-synthesis` i `src/index.css`).

**Farge og tema.** Hold deg til ett helhetlig uttrykk. Alle farger er CSS-variabler i `src/index.css`, ingen fargekoder strødd rundt i komponentene. Én dominerende farge med en skarp aksent er bedre enn en forsiktig palett der alt veier like mye. Hent gjerne inspirasjon fra kulturhistorie, trykksaker og editortemaer, ikke fra andre apper.

**Bevegelse.** Bruk animasjon der den betyr noe. Ett godt koreografert øyeblikk – siden som kommer til syne del for del (`animation-delay`) – gir mer glede enn mange små effekter overalt. Løs det i CSS der det går. All bevegelse skrus av med `prefers-reduced-motion`.

**Bakgrunn.** Gi siden dybde og stemning i stedet for en flat farge: lag på lag med CSS-toninger, geometriske mønstre eller effekter som hører til uttrykket. Bakgrunnen skal aldri gå ut over lesbarheten; tekst står på flater med god kontrast.

**Unngå** de slitte valgene: skriftene over, lilla toninger på hvitt, forutsigbare oppsett og komponenter som ser ut som et hvilket som helst designsystem.

## Uttrykket vi har valgt: sjakkboka og klubblokalet

Prinsippene over er retningen. Dette er hvordan de er brukt her, så nye deler passer inn i det som finnes. Vil man bytte uttrykk, bytter man det helt, ikke bit for bit.

- **Lyst tema – sjakkboka.** Elfenbensfarget papir, blekk i mørk flaskegrønn, og messing som skarp aksent: det som er gammelt og trykt, som en åpningsbok med diagrammer. Overskriftene har dobbel linje under seg, som i en trykt bok.
- **Mørkt tema – klubblokalet om kvelden.** Mørkt grønt filt, elfenbensfarget tekst og et varmt messingskjær fra lampa over brettet.
- **Grønt betyr riktig.** Aksentfargen (`--aksent`) er også fargen for et godt trekk, rødt (`--feil`) for et feil. Messing (`--messing`) er pynt og fremheving: stikktitler, den aktive fanen, det siste trekket. Messing brukes aldri for å si at noe er riktig eller galt.
- **Skriftene.** Newsreader til overskrifter og store tall, i vekt 600 (`--skrift-tittel-vekt`). Den har optisk størrelse, så den er like lesbar i små titler som i store, og tallene står på linjen. Schibsted Grotesk til brødtekst – laget for Schibsted i Oslo, så den har norsk opphav. Azeret Mono til notasjon og koordinater.
- **Bakgrunnen.** Et svakt sjakkbrettmønster som toner ut nedover, et lys ovenfra og litt papirkorn, alt i én bakgrunn som ruller med siden. Ingen lag ligger fast i vinduet, for da glir de forbi hverandre og bakgrunnen ser todelt ut. Toppen ligger rett på bakgrunnen, skilt fra innholdet med dobbel linje.
- **Bevegelse.** Når siden lastes, tegnes springertrekket i logoen, og innholdet kommer til syne del for del. Ellers er det rolig: brettet og treningen skal ikke forstyrres. Vaktposten er unntaket, for den er et spill: rammen blinker når alarmen går, et treff slår messinggnister fra ruta der straffen landet, og brettet rister når en bukk slipper forbi.
- **Belønningene.** Rekkefigurene er laget av tre og metall – buksbom, valnøtt, bronse, sølv og gull – i samme rekkefølge som gradene på trofeene, ikke i godterifarger. Som brikkefargene følger materialene ikke temaet. Rekken vises også på et sjakkbrett med de siste 64 dagene, der dagene lyser i messing.
- **Økten på mobil.** På smale skjermer er økten en app på én skjerm (ADR 0014): ingen topp eller bunntekst, brettet fra kant til kant med vurderingsstolpen liggende over, og domkortet nederst der tommelen er. Domkortet og arket med resten har rett kant med dobbel linje øverst, som en fotnote i en trykt bok, ikke runde hjørner som et vanlig bunnark.
- **Brett og brikkefarger.** Brettet følger temaet. Hvitt og sort som brikkefarger (fargevalg, vurderingsstolpen) er faste og følger ikke temaet.

Skriftene hentes fra Google Fonts i `index.html`. Bytter man skrift, må personvernerklæringen fortsatt stemme (den nevner Google Fonts), og `sw.js` tar vare på skriftene så appen virker uten nett.
