// Viser hvilke åpningsnavn et mønster treffer, og om noen av dem kan nås i treneren.
// Bruk (fra prosjektroten):  node .claude/skills/trofebilde/sjekk-navn.mjs "^Halloween Gambit|Halloween"
import { readFileSync } from 'node:fs';

const monster = process.argv[2];
if (!monster) {
  console.error('Bruk: node .claude/skills/trofebilde/sjekk-navn.mjs "<regulært uttrykk>"');
  process.exit(1);
}
const treff = new RegExp(monster);
const les = (fil) => JSON.parse(readFileSync(`public/data/${fil}`, 'utf8'));
const navn = [...new Set(Object.values(les('apningsnavn.json').navn).map((n) => n[1]))];
const apninger = les('apninger.json').apninger;

const traffNavn = navn.filter((n) => treff.test(n)).sort();
const trenbare = apninger.filter((a) => treff.test(a.navn)).sort((a, b) => b.partier - a.partier);

console.log(`Åpningsnavn som treffer (${traffNavn.length}):`);
for (const n of traffNavn) console.log(`  ${n}`);
console.log(`\nTrenbare åpninger som treffer (${trenbare.length}):`);
for (const a of trenbare.slice(0, 15)) console.log(`  ${a.navn}  [${a.id}]  ${a.partier.toLocaleString('nb')} partier`);
if (trenbare.length > 15) console.log(`  … og ${trenbare.length - 15} til`);

if (!traffNavn.length) console.log('\nINGEN TREFF: navnet finnes ikke i Lichess-lista, så funnet kan aldri vinnes.');
else if (!trenbare.length)
  console.log(
    '\nIngen trenbar åpning har navnet. Funnet kan bare vinnes ved å spille seg inn i stillingen fra en\n' +
      'annen åpning. Finn en trenbar åpning som fører dit, og prøv i nettleseren at det faktisk skjer.',
  );
