// Sunpatch Garden — the hand-in program (Node 22, standard library
// only). It copies this repository's game/ and screenshots/ into the
// grader's output directory and writes the dossier the judge reads,
// using the kit's vendored library. Outside the grader, the output
// directory comes from MAKEFUN_OUTPUT_DIR:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  buildDossier,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn() {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }

  const dossier = buildDossier(out, caps);
  const dossierPath = join(out, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  return { path: dossierPath, bytes: Buffer.byteLength(dossier) };
}

try {
  const written = handIn();
  console.log(`Sunpatch Garden handed in: ${written.path} (${written.bytes} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: the dossier was refused: ${err.message}`);
    console.error(`(limits: at most ${DOSSIER_MAX_IMAGES} screenshots of ${DOSSIER_MAX_BYTES} bytes each; game/ under its file and byte caps)`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
