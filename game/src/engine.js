// engine.js — the hunt itself: lay out a scene's ~70 motifs from a seed,
// mutate exactly 7 of them in the twin, and judge clicks against the lies.
// Deterministic per scene, so the atlas is the same 168 differences for
// every player and a star means the same thing on every machine.

import { SCENES, TIER_RULES, DIFFERENCES_PER_SCENE, MUTATION_KINDS } from './scenes.js';
import { PANEL_W, PANEL_H } from './paint.js';

export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTES = [
  ['#ff6b57', '#ffd166', '#39c2a5', '#ff8fa3', '#7ec8e3', '#f2a65a'],
  ['#e8e3d8', '#c97b5a', '#7fb069', '#5a8ab0', '#d64541', '#f2d57a'],
  ['#a8324a', '#e07f2e', '#3f7d8c', '#8a6bb8', '#6aa84f', '#e8c86b'],
  ['#f4f0e6', '#8ec9e8', '#ffb84f', '#ff8fa3', '#9fd8c9', '#c9b8e8'],
];

// Lay motifs in three depth rows so scenes feel inhabited, not scattered:
// small far things near the ridge, big near things along the bottom.
export function layoutScene(sceneIndex) {
  const scene = SCENES[sceneIndex];
  const rand = seededRandom(0x9e3779b9 ^ (sceneIndex * 2654435761));
  const palette = PALETTES[sceneIndex % PALETTES.length];
  const rows = [
    { y: 150, n: 16, s: 0.55 },
    { y: 228, n: 18, s: 0.78 },
    { y: 312, n: 16, s: 1.0 },
    { y: 392, n: 14, s: 1.28 },
  ];
  const motifs = [];
  for (const row of rows) {
    for (let i = 0; i < row.n; i++) {
      const kind = scene.motifs[Math.floor(rand() * scene.motifs.length)];
      motifs.push({
        id: motifs.length,
        kind,
        x: 34 + (i + 0.5) * ((PANEL_W - 68) / row.n) + (rand() - 0.5) * 22,
        y: row.y + (rand() - 0.5) * 44,
        s: row.s * (0.85 + rand() * 0.4),
        color: palette[Math.floor(rand() * palette.length)],
        flip: rand() < 0.4,
        stripe: rand() < 0.45,
        tilt: (rand() - 0.5) * 0.1,
        lit: rand() < 0.75,
        hat: null,
        pattern: Math.floor(rand() * 3),
      });
    }
  }
  // a few sky motifs where the scene's cast allows them
  const skyKinds = scene.motifs.filter((k) =>
    ['kite', 'balloon', 'cloud', 'bird', 'star', 'bubble', 'fish'].includes(k));
  for (let i = 0; i < 8 && skyKinds.length; i++) {
    motifs.push({
      id: motifs.length,
      kind: skyKinds[Math.floor(rand() * skyKinds.length)],
      x: 40 + rand() * (PANEL_W - 80),
      y: 36 + rand() * 96,
      s: 0.55 + rand() * 0.5,
      color: palette[Math.floor(rand() * palette.length)],
      flip: rand() < 0.5, stripe: rand() < 0.4, tilt: (rand() - 0.5) * 0.16,
      lit: rand() < 0.8, hat: null, pattern: Math.floor(rand() * 3),
    });
  }
  return motifs;
}

// Pick 7 motifs spread across the panel (one per zone of a 4x2 grid, last
// zone skipped) so no two lies hide in the same corner.
function pickDifferenceMotifs(motifs, rand) {
  const zones = new Map();
  for (const m of motifs) {
    const z = Math.min(3, Math.floor(m.x / (PANEL_W / 4))) +
      4 * Math.min(1, Math.floor(m.y / (PANEL_H / 2)));
    if (!zones.has(z)) zones.set(z, []);
    zones.get(z).push(m);
  }
  const picked = [];
  const zoneKeys = [...zones.keys()].sort(() => rand() - 0.5);
  for (const z of zoneKeys) {
    if (picked.length >= DIFFERENCES_PER_SCENE) break;
    const pool = zones.get(z).filter((m) => m.s >= 0.62);
    if (pool.length) picked.push(pool[Math.floor(rand() * pool.length)]);
  }
  while (picked.length < DIFFERENCES_PER_SCENE) {
    const m = motifs[Math.floor(rand() * motifs.length)];
    if (!picked.includes(m) && m.s >= 0.62) picked.push(m);
  }
  return picked;
}

const RECOLOURS = ['#ff2e63', '#08d9d6', '#f9ed69', '#6a2c70', '#00b8a9', '#f6416c', '#3f72af'];

function mutate(motif, kind, tier, rand) {
  const twin = { ...motif };
  const rules = TIER_RULES[tier];
  switch (kind) {
    case 'recolour':
      twin.color = RECOLOURS[Math.floor(rand() * RECOLOURS.length)];
      if (twin.color === motif.color) twin.color = '#ff2e63';
      break;
    case 'vanish': twin.vanished = true; break;
    case 'grow': twin.s = motif.s * (1 + rules.scaleDelta); break;
    case 'shrink': twin.s = motif.s * (1 - rules.scaleDelta * 0.8); break;
    case 'mirror-flip': twin.flip = !motif.flip; twin.tilt = -motif.tilt - 0.14; break;
    case 'stripe-toggle': twin.stripe = !motif.stripe; break;
    case 'slide-sideways': twin.x = motif.x + (motif.x < PANEL_W / 2 ? rules.slide : -rules.slide); break;
    case 'lamp-out': twin.lit = !motif.lit; break;
    case 'swap-hat': twin.hat = motif.hat ? null : RECOLOURS[Math.floor(rand() * RECOLOURS.length)]; break;
    case 'double': twin.doubled = true; break;
    case 'tilt': twin.tilt = motif.tilt + (tier === 2 ? 0.34 : 0.5); break;
    case 'pattern-swap': twin.pattern = (motif.pattern + 1) % 3; twin.stripe = !motif.stripe; break;
  }
  return twin;
}

// Build both panels and the answer key for one scene.
export function buildScene(sceneIndex) {
  const scene = SCENES[sceneIndex];
  const rand = seededRandom(0x51ab3 ^ (sceneIndex * 40503));
  const original = layoutScene(sceneIndex);
  const chosen = pickDifferenceMotifs(original, rand);
  // rotate through all 12 mutation kinds across the atlas, 7 at a time
  const kinds = [];
  for (let i = 0; i < DIFFERENCES_PER_SCENE; i++) {
    kinds.push(MUTATION_KINDS[(sceneIndex * DIFFERENCES_PER_SCENE + i) % MUTATION_KINDS.length]);
  }
  const differences = chosen.map((motif, i) => ({
    id: i,
    motifId: motif.id,
    kind: kinds[i],
    x: motif.x,
    y: motif.y,
    r: Math.max(30, 34 * motif.s),
    found: false,
    label: describeDifference(motif, kinds[i]),
  }));
  const twinById = new Map();
  differences.forEach((d, i) => {
    twinById.set(d.motifId, mutate(original[d.motifId], kinds[i], scene.tier, rand));
  });
  const twin = original.map((m) => twinById.get(m.id) || m);
  return { scene, sceneIndex, original, twin, differences };
}

function describeDifference(motif, kind) {
  const thing = motif.kind.replace(/([a-z])([A-Z])/g, '$1 $2');
  const verbs = {
    'recolour': `the ${thing} changed colour`,
    'vanish': `the ${thing} vanished`,
    'grow': `the ${thing} grew`,
    'shrink': `the ${thing} shrank`,
    'mirror-flip': `the ${thing} faces the other way`,
    'stripe-toggle': `the ${thing} gained or lost its stripes`,
    'slide-sideways': `the ${thing} slid sideways`,
    'lamp-out': `the ${thing} lit up, or went dark`,
    'swap-hat': `the ${thing} is wearing a hat now`,
    'double': `the ${thing} doubled`,
    'tilt': `the ${thing} is leaning`,
    'pattern-swap': `the ${thing} changed its pattern`,
  };
  return verbs[kind] || `the ${thing} changed`;
}

// A click hits a difference when it lands inside its ring on either panel.
export function judgeClick(differences, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const d of differences) {
    if (d.found) continue;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestDist) { best = d; bestDist = dist; }
  }
  return best;
}

export function starsFor({ mistakes, hintsUsed, secondsUsed, par }) {
  if (mistakes === 0 && hintsUsed === 0 && secondsUsed <= par) return 3;
  if (hintsUsed === 0) return 2;
  return 1;
}

export function totalDifferences() {
  return SCENES.length * DIFFERENCES_PER_SCENE;
}
