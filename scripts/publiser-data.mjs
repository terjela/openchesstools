// Laster opp de lokalt bygde åpningsdataene som en GitHub-release, så bygget kan hente dem.
// Krever GitHub CLI (gh) og innlogging. Øk DATA_VERSJON i datarelease.mjs først.

import { execFileSync } from 'node:child_process';
import { DATA_VERSJON, FILER, REPO } from './datarelease.mjs';

execFileSync(
  'gh',
  [
    'release', 'create', DATA_VERSJON,
    ...FILER.map((fil) => `public/data/${fil}`),
    '--repo', REPO,
    '--title', `Åpningsdata ${DATA_VERSJON}`,
    '--notes', 'Ferdigbygd stillingslager og forklaringer (npm run data). Hentes av bygget med npm run hent-data.',
    '--latest=false',
  ],
  { stdio: 'inherit' },
);
