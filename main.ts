// Paw League hand-in program (Node 22, standard library only).
//
// The entry is the static game in game/ plus its screenshots. This program
// copies both into the output directory and writes dossier.json with the
// vendored make.fun library, which is the summary the judge reads. Run it
// locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// In the grader, /output is used when MAKEFUN_OUTPUT_DIR is not set.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The same caps the sealed gate applies, so a local run refuses exactly
// what the grader would refuse instead of failing silently there.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log('Paw League dossier written to ' + join(out, 'dossier.json'));
} catch (err) {
  if (err instanceof DossierError) {
    console.error('dossier refused: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
