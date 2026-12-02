---
status: accepted
---

# Økten har en egen visning på mobil

På en smal skjerm ble økten i åpningstreneren en lang side: brettet øverst, og under det dommen, teorien, trekklisten, fremdriften og linjekartet. Etter et feil trekk lå teoritrekkene under kanten av skjermen, så brukeren måtte rulle bort fra brettet for å velge et bedre trekk, og tilbake for å se det.

Derfor får vinduer som er 640 piksler brede eller smalere en egen visning av økten, bygd som en app på én skjerm uten rulling. Rammen viker (`useFullskjerm`), så toppen og bunnteksten er borte. Øverst står en topplinje med vei tilbake, en trekkstripe og en liggende vurderingsstolpe over brettet, som tar hele bredden. Nederst står domkortet med dommen, teoritrekkene som brikker, oppgaven og knappene. Fremdrift, linjekart, trekklisten og forklaringen ligger i et ark som dras opp. Brettet krymper heller enn at domkortet blir for lite, og på lave skjermer går trekkstripen bort.

Logikken i økten er den samme: `Okt` har tilstanden og velger visning. Dommen og kortene i panelet er delt mellom visningene; bare oppsettet og teoritrekkene er egne. På mobil viser første trykk på et teoritrekk det på brettet, og en knapp spiller det. Et riktig trekk som motstanderen alt har svart på, står med én linje i domkortet, mens resten av dommene står hele.

## Considered Options

- **Bare responsiv CSS for den vanlige visningen.** Rekkefølgen og innholdet er de samme som på stor skjerm, så siden blir lang uansett, og teoritrekkene havner langt fra brettet.
- **En egen komponent med en hook for tilstanden (`useOkt`).** Ryddigere skille, men en stor omskriving av økten uten at oppførselen endres. Kan gjøres senere om visningene glir mer fra hverandre.

## Consequences

- Visningen velges etter bredden, ikke etter om skjermen er berøringsskjerm. Et smalt vindu på en datamaskin får også mobilvisningen.
- Endringer i økten må vises i begge oppsettene. Det som står i dommen og i kortene, er delt og endres ett sted.
- Uten trekkstripen (lave skjermer) går man tilbake med knappen eller fra trekklisten i arket.
