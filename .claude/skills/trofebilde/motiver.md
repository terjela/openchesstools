# Motivene som er i bruk

Hold denne lista à jour når et bilde lages eller byttes, så et bilde kan lages på nytt i samme stil.
Hvert motiv settes inn i malen i [SKILL.md](SKILL.md) som `<farge> <brikke>` og `<rekvisitter>`.
Frø er 42 der ikke annet står.

## Brikkebeskrivelser som virker

| Brikke | Tekst i malen |
|---|---|
| Bonde | `chess pawn piece (round ball head on a cone body)` |
| Springer | `chess knight piece (horse head)` |
| Tårn | `chess rook piece: a round cylindrical castle tower with square battlements on top,` |
| Konge | `tall chess king piece with a small cross on top,` |
| Dronning | `chess queen piece with a jagged crown-shaped top,` |

Løper er upålitelig: modellen lager en konge med kors. Bruk en av de andre.

## Åpninger

| Bildenavn | Farge og brikke | Rekvisitter |
|---|---|---|
| `sicilian-defense` | orange bonde | wearing big sunglasses and holding a giant yellow lemon |
| `french-defense` | blue tårn | wearing a red beret and holding a giant baguette |
| `italian-game` | green springer | wearing a big white chef hat and holding a huge pizza |
| `caro-kann-defense` | purple bonde | wearing a shiny silver knight helmet and peeking out from behind a huge medieval shield |
| `scandinavian-defense` | light blue bonde | wearing a big horned viking helmet and holding a large round wooden shield |
| `english-opening` | red bonde, frø 7 | wearing a plain black bowler hat and a monocle, holding one big white teacup in one hand and one closed black umbrella in the other hand |
| `scotch-game` | green tårn, frø 7 (`tiny green clay arms`) | wearing a red tartan scarf and a red tartan cap with a pompom, hugging a big bagpipe with a red tartan bag and wooden pipes |
| `ruy-lopez` | orange konge | wearing a big flowing red cape and holding a huge red rose |
| `queen-s-gambit` | pink dronning | with a mischievous smile, tossing a small chess pawn high in the air |
| `london-system` | red bonde | wearing a very tall black furry royal guard hat and holding a big red double-decker toy bus |
| `king-s-pawn-game` | blue bonde | wearing a big golden king's crown that is too large for it and holding a golden scepter |
| `queen-s-pawn-game` | purple bonde | wearing a sparkly silver tiara and a big pearl necklace, holding a magic wand with a star |
| `king-s-knight-opening` | teal springer | wearing a golden crown and a royal red cape, blowing a big golden trumpet |
| `indian-defense` | orange konge | standing on the back of a small friendly grey elephant that wears a colorful decorated blanket |
| `zukertort-opening` | light blue springer | wearing a red racing helmet and waving a big black and white checkered start flag (springeren er først ut) |
| `pirc-defense` | green bonde | peeking out from the doorway of a cozy little red brick house with a chimney (sort bygger et lite hus rundt kongen) |
| `bishop-s-opening` | purple bonde | wearing a very tall pointed white and gold bishop hat and holding a long golden curled staff |
| `vienna-game` | orange tårn | playing a big brown violin with a bow, colorful musical notes floating around |
| `petrov-s-defense` | red springer | wearing a big furry winter hat with ear flaps and holding a colorful painted wooden nesting doll (heter også russisk forsvar) |
| `philidor-defense` | teal bonde | wearing a big white curly powdered wig and conducting with a conductor's baton, colorful musical notes floating around (Philidor var komponist) |
| `four-knights-game` | fire springere, egen prompt (se under), frø 2 | (ingen) |
| `center-game` | red bonde | hugging one big flat round dartboard with white and blue rings and a yellow bullseye, one dart stuck in the bullseye |

## Funn

| Bildenavn | Farge og brikke | Rekvisitter | Hvorfor dette motivet |
|---|---|---|---|
| `funn-fried-liver` | brown springer | wearing a chef apron and holding a huge frying pan with sizzling food and little flames | «stekt lever» |
| `funn-dragon` | green springer `whose head is a friendly dragon head` | with small dragon wings on its back, breathing a little orange flame | navnet |
| `funn-elephant` | grey bonde | with huge floppy elephant ears and a long curly elephant trunk | navnet |
| `funn-bird` | yellow bonde | with a huge colorful parrot sitting on top of its head and a few feathers floating around | navnet |
| `funn-rat` | grey bonde | with big round rat ears, whiskers and a long pink tail, holding a giant wedge of yellow cheese | navnet |
| `funn-snake` | yellow bonde | with a huge friendly green snake coiled around its body, the snake smiling | navnet |
| `funn-englund` | purple bonde (`small round ball head, thin neck collar, cone body`), frø 7 | with a sneaky smile, holding a big wooden mousetrap with a wedge of yellow cheese on it | åpningen er kjent for en tidlig felle |
| `funn-kings-gambit` | golden yellow konge | wearing a royal red robe with white fur trim and holding out a big wrapped gift box with a ribbon | en gambit er en gave |
| `funn-wayward-queen` | pink dronning | carrying a big hiking backpack, holding a big brass compass and a small suitcase, looking adventurous | dronningen på avveie |
| `funn-danish` | red tårn | wearing a white baker hat and holding a giant swirly danish pastry with icing | wienerbrød heter «danish» |
| `funn-polish` | orange bonde (uten `tiny clay arms`) | covered in shaggy orange orangutan fur with very long orangutan arms, holding a big banana | åpningen heter også Orangutan |
| `funn-hippo` | purple bonde `whose head is a big round hippopotamus head with tiny ears and a wide open smiling mouth with two big teeth` | (ingen) | navnet |

## Erfaringer

- Positiv beskrivelse virker; forbud virker dårlig. «The character's whole body is a … chess piece»
  holder mennesker ute, «no human» alene gjør det ikke.
- Ordene «riding», «king», «queen» og «bishop» uten en beskrivelse av formen trekker mot mennesker.
- Kart, skilt, bøker og aviser gir tekst i bildet. Velg rekvisitter uten skrift.
- Modellen dobler gjerne rekvisitten (to pizzaer, to busser). Skriv «one … in one hand» når det
  betyr noe.
- «Standing next to» en stor rekvisitt gir gjerne to figurer. La brikken holde eller klemme den.
- Musikknoter går bra; de blir ikke lest som tekst.
- Modellen kan ikke telle. «Four knights» ga tre eller fem i ti av elleve forsøk. Skal bildet ha et
  bestemt antall figurer, beskriv dem på rad fra venstre til høyre med hver sin farge, lag bildet
  med flere frø (1, 2, 3 …) og velg det som har riktig antall. Å lage figurene hver for seg og
  lime dem sammen er prøvd og ser ikke bra ut.
- Kremfarget brikke forsvinner mot bakgrunnen. Gi brikken alltid en tydelig farge.

## Egne prompter

`four-knights-game` følger ikke malen, fordi bildet har fire figurer:

> Cute toy mascots made of clay, plasticine 3D render, soft studio lighting, chunky rounded shapes,
> plain cream background, no text, no people. A single row of four glossy chess knight pieces (horse
> heads) on round bases, seen from the front, evenly spaced with gaps between them. From left to
> right: first a red knight, second a blue knight, third a green knight, fourth a yellow knight. Each
> has two big googly cartoon eyes and a happy smile. Nothing else in the picture.
