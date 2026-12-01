// Lager PNG-ikonene til appen (manifest.webmanifest og apple-touch-icon) fra SVG-ene i public/.
// Kjøres for hånd når merket endres, og PNG-ene committes. Krever Playwright med Chromium
// (`npx playwright install chromium`), som ikke er en avhengighet i prosjektet.
//
//   node scripts/lag-ikoner.mjs

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

// Med require finnes også en Playwright som er installert globalt (NODE_PATH).
const { chromium } = createRequire(import.meta.url)('playwright');

const IKONER = [
  { svg: 'public/favicon.svg', fil: 'public/ikoner/ikon-192.png', storrelse: 192 },
  { svg: 'public/favicon.svg', fil: 'public/ikoner/ikon-512.png', storrelse: 512 },
  { svg: 'public/ikoner/maskerbar.svg', fil: 'public/ikoner/maskerbar-512.png', storrelse: 512 },
  // iOS legger på runde hjørner selv og viser gjennomsiktige hjørner som svart, så den får hel flate.
  { svg: 'public/ikoner/maskerbar.svg', fil: 'public/ikoner/apple-touch-icon.png', storrelse: 180 },
];

const nettleser = await chromium.launch();
const side = await nettleser.newPage();
for (const { svg, fil, storrelse } of IKONER) {
  await side.setViewportSize({ width: storrelse, height: storrelse });
  const data = Buffer.from(readFileSync(svg)).toString('base64');
  await side.setContent(
    `<style>html,body{margin:0;background:transparent}</style><img src="data:image/svg+xml;base64,${data}" width="${storrelse}" height="${storrelse}" style="display:block">`,
  );
  await side.screenshot({ path: fil, omitBackground: true });
  console.log(fil);
}
await nettleser.close();
