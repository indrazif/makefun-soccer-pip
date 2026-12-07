// Hand-in program for "Monsoon Cup", a knockout football game.
// Copies game/ and screenshots/ into the output directory and writes dossier.json there with the
// kit's unchanged buildDossier, so the judge's view is built from exactly these files.
// Local run:  MAKEFUN_OUTPUT_DIR=out node main.ts   (the grader uses /output)

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: four screenshots of at most 256 KiB, 160 KiB of source text in the dossier.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });

const shotDir = join(root, 'screenshots');
// Only JPEG/PNG files go out, never a hidden file, and the bounty wants three or four of them;
// the first by name (1-match.jpg) is the cover of the contact sheet.
const shots = existsSync(shotDir) ? readdirSync(shotDir).filter((n) => /\.(jpe?g|png)$/i.test(n) && !n.startsWith('.')).sort() : [];
if (shots.length < 3 || shots.length > caps.screenshots!.max) {
  console.error(`expected 3-${caps.screenshots!.max} screenshots, found ${shots.length}`);
  process.exit(1);
}
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
for (const name of shots) cpSync(join(shotDir, name), join(outDir, 'screenshots', name));

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`dossier.json: ${dossier.byteLength} bytes, ${shots.length} screenshots -> ${outDir}`);
} catch (err) {
  console.error(err instanceof DossierError ? `dossier limit hit: ${err.message}` : String(err));
  process.exit(1);
}
