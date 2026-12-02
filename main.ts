// Sunpatch Garden — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file into /output and
// writes /output/dossier.json with the kit's vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function treeProblems(dir: string): string[] {
  const found: string[] = [];
  const walk = (rel: string) => {
    let entries;
    try {
      entries = readdirSync(rel === '' ? dir : join(dir, rel), { withFileTypes: true });
    } catch {
      found.push(`cannot read ${rel === '' ? dir : join(dir, rel)}`);
      return;
    }
    for (const e of entries) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      const st = lstatSync(join(dir, path));
      if (st.isDirectory()) walk(path);
      else if (!st.isFile()) found.push(`${path} is not a plain file`);
    }
  };
  walk('');
  return found;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.'))
  : [];
if (shots.length === 0 || shots.length > 4) {
  console.error(`main.ts: screenshots/ must hold 1 to 4 images, found ${shots.length}`);
  process.exitCode = 1;
} else {
  const bad = treeProblems(join(out, 'game'));
  if (bad.length > 0) {
    console.error(`main.ts: game/ has entries that are not plain files:\n${bad.map((b) => `  ${b}`).join('\n')}`);
    process.exitCode = 1;
  } else {
    try {
      writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    } catch (err) {
      if (err instanceof DossierError) {
        console.error(`main.ts: no dossier.json written: ${err.message}`);
        process.exitCode = 1;
      } else {
        throw err;
      }
    }
  }
}
