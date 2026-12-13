// Rawa Fajar entry program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into the output directory
// (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes dossier.json
// with the vendored make.fun library. Fully deterministic: sorted copying,
// no timestamps, no randomness — two runs produce byte-identical output.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copySorted(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  const names = readdirSync(from, { withFileTypes: true })
    .map((e) => e.name)
    .sort();
  for (const name of names) {
    cpSync(join(from, name), join(to, name), { recursive: true });
  }
}

mkdirSync(out, { recursive: true });
copySorted(join(here, 'game'), join(out, 'game'));
if (existsSync(join(here, 'screenshots'))) {
  copySorted(join(here, 'screenshots'), join(out, 'screenshots'));
} else {
  mkdirSync(join(out, 'screenshots'), { recursive: true });
}

// Caps from the competition gate: only text_max_bytes shapes the dossier
// bytes; the rest refuse an entry the scorer would refuse anyway
// (max 4 screenshots at 256 KiB, game tree within its file/byte caps).
try {
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written (${dossier.length} bytes) to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
