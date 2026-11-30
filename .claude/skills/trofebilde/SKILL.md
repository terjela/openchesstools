---
name: trofebilde
description: Legg til, endre eller fjern et Funn i åpningstreneren, eller lag eller bytt et trofébilde (for et Funn eller for en åpning). Bruk når brukeren vil ha et nytt funn, et nytt eller bedre bilde, endre hvilke åpningsnavn et funn treffer, eller gi en åpningsfamilie eget bilde.
---

# Funn og trofébilder

Et **Funn** er et trofé for å ha oppdaget en åpning med et navn det er verdt å samle på (se «Funn»
i `GLOSSARY.md`). Det består av tre ting som må stemme med hverandre: en oppføring i `FUNN`, et
bilde, og en test. Et **Åpningsbilde** er et trofé med figuren til en åpningsfamilie, vunnet ved 15 godkjente svar i
familien; stigen i hver åpning bruker samme bilde. For et åpningsbilde er det bare bildet som lages:
trofeet finnes av seg selv for alle familier som har et bilde.

Filene:

- `src/verktoy/apningstrener/trofeer.ts`: `FUNN` (id, navn, treff) og `bildeFor()`.
- `src/verktoy/apningstrener/trofeer.test.ts`: testene for `funnI` og `bildeFor`.
- `public/data/trofeer/`: bildene og `bilder.json`, lista over hvilke som finnes.
- [motiver.md](motiver.md): motivet bak hvert bilde, og hva som virker i bildemodellen.
- `prover/trofebilder/`: rådata fra bildemodellen. Ikke en del av appen.

Kjør alle kommandoer fra prosjektroten.

## Regler som ikke må brytes

1. **Id-en til et Funn endres aldri.** Vunne Funn ligger lagret hos brukerne som `funn:<id>`.
   Bytter du id, mister alle som har vunnet det, trofeet sitt. Navn, treff og bilde kan endres fritt.
2. **Et Funn fjernes ved å ta det ut av `FUNN`.** Det forsvinner da fra hylla. Bruk ikke id-en på
   nytt til noe annet senere.
3. **Hovedpersonen er en sjakkbrikke, aldri et menneske.** Tull med hatter, mat og dyr, ikke med
   folkeslag. Et bilde der figuren har blitt et menneske, lages på nytt.
4. **Ingen tekst i bildet.**
5. **Se på hvert bilde selv** (Read-verktøyet viser bilder) før det tas inn. Ikke ta inn et bilde
   usett, og ikke la en hjelper vurdere det på nedskalerte ark alene.
6. **Vis brukeren bildet før det tas inn** når motivet er ditt eget påfunn og ikke følger av navnet.

## Nytt Funn

### 1. Sjekk navnet

```
node .claude/skills/trofebilde/sjekk-navn.mjs "<regulært uttrykk>"
```

Skriptet lister alle åpningsnavn mønsteret treffer, og hvilke trenbare åpninger som har navnet.

- Les hele lista. Mønsteret skal treffe det du mener og ingenting annet: `Fried Liver` treffer også
  «Anti-Fried Liver Defense», `^Englund Gambit` treffer også «Englund Gambit Declined». Stram inn
  med `^`, hele navnet eller `(?! …)` til lista er riktig.
- Ingen treff betyr at Funnet aldri kan vinnes. Finn navnet slik Lichess skriver det.
- Ingen trenbar åpning betyr at Funnet bare kan vinnes ved å spille seg inn i stillingen fra en
  annen åpning. Si det til brukeren, og prøv i nettleseren at det går (steg 6).

### 2. Legg det inn i `FUNN`

```ts
{ id: 'halloween', navn: 'Halloween Gambit', treff: /Halloween Gambit/ },
```

- `id`: små bokstaver, tall og bindestrek. Bildet får navnet `funn-<id>`.
- `navn`: slik det skal stå på hylla. Kan avvike fra Lichess-navnet (for eksempel «Orangutan» for
  Polish Opening) når det gjør bildet lettere å forstå.
- Rekkefølgen i `FUNN` er rekkefølgen på hylla.

Legg til en linje i testen «kjenner igjen funn på åpningsnavnet» i `trofeer.test.ts`: ett navn som
skal treffe, og ett som ligner men ikke skal.

### 3. Skriv motivet

Malen, som alle bildene bruker uendret:

> Cute toy mascot made of clay, plasticine 3D render, soft studio lighting, chunky rounded shapes,
> plain cream background, one centered character, no text, no people. The character's whole body is
> a glossy **\<farge\> \<brikke\>** standing on a round base, with two big googly cartoon eyes on
> the piece and tiny clay arms, **\<rekvisitter\>**. The props are big, colorful and exaggerated,
> funny.

- Brikkebeskrivelsene som virker, står i [motiver.md](motiver.md). Bruk dem ordrett.
- Velg en farge som skiller seg fra bildene ved siden av på hylla.
- Én eller to store rekvisitter som forklarer navnet for et barn. Kan du ikke si på én setning
  hvorfor motivet passer til navnet, er motivet for søkt: velg et annet, eller foreslå brukeren et
  Funn med et navn som gir bildet selv.
- Les «Erfaringer» i motiver.md før du skriver.

### 4. Lag bildet

Replicate, modell `black-forest-labs/flux-schnell` (Apache 2.0, rundt 0,003 USD per bilde):

```json
{ "prompt": "<malen utfylt>", "seed": 42, "aspect_ratio": "1:1", "output_format": "webp",
  "output_quality": 90, "num_inference_steps": 4 }
```

Bruk `create_models_predictions` med `Prefer: wait` og `jq_filter: {status, output}`. Legg aldri
navn, e-post eller annet om brukeren i prompten. Last ned med curl, bare fra `replicate.delivery`,
til `prover/trofebilder/<dato>/funn-<id>.webp`.

Trenger motivet et bestemt antall figurer (fire springere), lag bildet med flere frø og velg det
som har riktig antall, for modellen kan ikke telle. Se «Egne prompter» i motiver.md.

### 5. Se på bildet og vurder omforsøk

Åpne bildet med Read og gå gjennom:

- Er kroppen en sjakkbrikke på rund fot, med øyne på brikken? Ikke et menneske?
- Er rekvisitten med, stor nok til å synes i 96 piksler, og forståelig?
- Ingen tekst, ingen ekstra figurer som forvirrer?
- Samme leire-stil og kremfargede bakgrunn som de andre?
- Noe som ikke hører hjemme i en app for barn?

Feiler noe, endre det ene som feilet: skriv om rekvisitten, bytt brikketype eller bytt frø (7 har
virket). Gi deg etter tre forsøk og si til brukeren hva som ikke lot seg lage. At brikketypen er
litt feil (et tårn med krone) er greit når bildet ellers er tydelig og morsomt.

### 6. Ta bildet inn og prøv

```
python .claude/skills/trofebilde/ta-inn-bilde.py prover/trofebilder/<dato>/funn-<id>.webp funn-<id>
npx tsc -b
npx vitest run
```

Skriptet skalerer til 384 px, lagrer i `public/data/trofeer/` og skriver `bilder.json` på nytt.
Rediger ikke `bilder.json` for hånd.

Prøv så i nettleseren, i en testprofil og ikke i brukerens egen:

- `/apningstrener/trofeer`: Funnet står under «Funn», grått, med riktig navn.
- Åpne en trenbar åpning fra steg 1 og svar riktig: «Nytt funn!» spretter opp med bildet. Å skru på
  «Vis et felt for å skrive trekk» i innstillingene gjør det enklere å spille trekk.

Før til slutt motivet inn i [motiver.md](motiver.md), med frø og hvorfor motivet passer.

## Endre et Funn

- **Nytt bilde:** steg 3–6 med samme bildenavn. Skriptet erstatter fila. Oppdater motiver.md.
- **Nytt navn på hylla:** endre `navn`. Id-en står.
- **Andre åpningsnavn:** endre `treff`, kjør steg 1 på nytt, og oppdater testen.

## Bilde til en åpning

Alle åpninger i en åpningsfamilie deler bilde. Bildenavnet er det `bildeFor(åpningsnavn)` gir:
familienavnet med små bokstaver og bindestreker (`caro-kann-defense`, `queen-s-gambit`).

- Lag bildet etter steg 3–6 med det bildenavnet. Ingen kodeendring trengs for en vanlig familie:
  når bildet står i `bilder.json`, dukker åpningsbildet opp på hylla, og trofeet `bilde:<bildenavn>`
  kan vinnes. Bildenavnet må derfor aldri endres etter at bildet er tatt i bruk.
- Fjernes et bilde fra `public/data/trofeer/`, forsvinner åpningsbildet fra hylla, og de som har
  vunnet det, ser det ikke lenger. Bytt heller ut bildet enn å fjerne det.
- Skal åpninger fra flere familier dele bilde (som London-systemet), legg en regel i `bildeFor()` og
  en linje i testen for den.
- Skal åpninger fra flere familier dele bilde, legg også navnet de har felles i `bildetittel()`.
- Samlenavn som «King's Pawn Game» har ingen egen karakter. Gi dem et enkelt motiv som forklarer
  navnet (en bonde med kongekrone), ikke noe søkt.
- Prøv i nettleseren: bildet står grått under «Åpningsbilder» på `/apningstrener/trofeer` med
  «0 av 15», og «Nytt åpningsbilde!» spretter opp ved det femtende godkjente svaret i familien.
