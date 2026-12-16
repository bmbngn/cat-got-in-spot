// SEASON SWAP — entry program (Node 22, standard library only).
//
// The game is the static site in game/ (index.html + ES modules, all
// art procedural canvas, no network). This program hands it in: it
// copies game/ and screenshots/ beside this file into the output
// directory and writes dossier.json there with the vendored make.fun
// library, under the scorer's caps. Output is deterministic: same
// tree in, same dossier bytes out.
//
// Local run:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally:
//   node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { lstatSync, readdirSync } from 'node:fs';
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

// The scorer's caps: text_max_bytes shapes the dossier bytes; the rest
// refuse entries the scorer would refuse (over 4 screenshots, one over
// 256 KiB, too many or too large game files, long paths).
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
  console.log(`dossier.json written: ${Buffer.byteLength(dossier)} bytes (cap 1572864)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message}`);
  for (const line of explainRefusals(out, caps)) console.error('  ' + line);
  process.exitCode = 1;
}

// ---- refusal diagnostics -------------------------------------------
// buildDossier stops at its first refusal; this walks the same tree
// and names every cap the entry breaks, so a local run shows all the
// fixes at once instead of one per attempt. It only stats files.

function explainRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  const num = (v: number): string => v.toLocaleString('en-US');

  const walk = (root: string, rel: string, acc: { path: string; bytes: number }[]): void => {
    let entries;
    try {
      entries = readdirSync(join(root, rel), { withFileTypes: true });
    } catch {
      found.push(`${rel || root} cannot be read`);
      return;
    }
    for (const e of entries) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      const st = lstatSync(join(root, path));
      if (st.isDirectory()) walk(root, path, acc);
      else if (st.isFile()) acc.push({ path, bytes: st.size });
      else found.push(`game/${path} is a link or special file (plain files only)`);
    }
  };

  if (!existsSync(gameDir)) {
    found.push('game/ is missing (it holds index.html and the game files)');
  } else {
    const files: { path: string; bytes: number }[] = [];
    walk(gameDir, '', files);
    const maxFiles = caps.game_max_files ?? Infinity;
    if (files.length > maxFiles) {
      found.push(`game/ has ${num(files.length)} files (max ${num(maxFiles)})`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    const maxBytes = caps.game_max_bytes ?? Infinity;
    if (total > maxBytes) {
      found.push(`game/ is ${num(total)} bytes (max ${num(maxBytes)})`);
    }
    const maxPath = caps.game_path_max_bytes ?? 1000;
    for (const f of files) {
      if (Buffer.byteLength(f.path) > maxPath) {
        found.push(`game/${f.path} path is ${num(Buffer.byteLength(f.path))} bytes (max ${num(maxPath)})`);
      }
    }
    if (!files.some((f) => f.path === 'index.html')) {
      found.push('game/index.html is missing');
    }
  }

  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((n) => /\.(png|jpe?g)$/i.test(n)).sort();
    const maxShots = caps.screenshots?.max ?? 4;
    const maxShotBytes = caps.screenshots?.max_bytes ?? 262144;
    if (shots.length > maxShots) {
      found.push(`screenshots/ has ${shots.length} pictures (max ${maxShots})`);
    }
    for (const name of shots) {
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > maxShotBytes) {
        found.push(`screenshots/${name} is ${num(bytes)} bytes (max ${num(maxShotBytes)})`);
      }
    }
  } else {
    found.push('screenshots/ is missing (3 or 4 PNG/JPEG captures of the game)');
  }
  return found;
}
