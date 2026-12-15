// main.ts — hand-in for Echo Atelier, a Blink Echo spot-the-difference
// game. Copies game/ and screenshots/ from this repository into the
// output directory and writes dossier.json with the kit library's
// buildDossier, byte for byte as the gate rebuilds it. Deterministic:
// the same repository always writes the same bytes.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output (RULES.txt).
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const HAND_IN_TREES = ['game', 'screenshots'] as const;

// The caps this competition's gate enforces (RULES.txt, "The gate").
const GATE_CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(repoDir, name);
  const to = join(outputDir, name);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  for (const tree of HAND_IN_TREES) copyTree(tree);
  // The dossier is built from the repository itself (game/ + screenshots/
  // in name order, first screenshot the cover), exactly as the sealed
  // scorer rebuilds it from /output.
  const dossier = buildDossier(repoDir, GATE_CAPS);
  if (dossier.length > 1536 * 1024) {
    throw new Error(`dossier.json would be ${dossier.length} bytes, past the 1.5 MiB cap`);
  }
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(
    `Echo Atelier handed in: ${HAND_IN_TREES.join('/, ')}/, dossier.json (${dossier.length} bytes)`,
  );
}

main();
