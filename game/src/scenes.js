// scenes.js — the atlas: 24 painted places, each with its own palette,
// motif cast and difficulty tier. A scene is data; paint.js draws it and
// engine.js hides exactly 7 differences inside it (24 x 7 = 168 in all).

export const DIFFERENCES_PER_SCENE = 7;
export const MUTATION_KINDS = [
  'recolour', 'vanish', 'grow', 'shrink', 'mirror-flip', 'stripe-toggle',
  'slide-sideways', 'lamp-out', 'swap-hat', 'double', 'tilt', 'pattern-swap',
];

// tier: 0 gentle (big, loud mutations), 1 keen, 2 master (small, quiet ones)
const S = (name, tier, sky, far, ground, accent, motifs, sun) =>
  ({ name, tier, sky, far, ground, accent, motifs, sun });

export const SCENES = [
  S('Lantern Harbor',        0, ['#2b4a73', '#f2a65a'], '#33506e', '#274b5e', '#ffd166', ['boat', 'lantern', 'house', 'bird', 'barrel'], 'low'),
  S('Paper Kite Hill',       0, ['#7ec8e3', '#fdf3d8'], '#8fbf7f', '#6aa84f', '#ff6b57', ['kite', 'tree', 'flower', 'cloud', 'bird'], 'high'),
  S('Night Market',          0, ['#2a2140', '#7a3b5e'], '#3a2c52', '#4a3049', '#ffb84f', ['stall', 'lantern', 'barrel', 'sign', 'cat'], 'moon'),
  S('Coral Reef',            0, ['#0e5a73', '#37b6a2'], '#14708a', '#e8d8a8', '#ff8fa3', ['fish', 'shell', 'starfish', 'weed', 'bubble'], 'none'),
  S('Alpine Village',        0, ['#a8d4f0', '#ffffff'], '#7fa8c9', '#eef4f8', '#d64541', ['house', 'pine', 'lamp', 'sign', 'bird'], 'high'),
  S('Desert Caravan',        0, ['#f7c873', '#fdeeda'], '#e0a458', '#eec27f', '#b5522f', ['tent', 'cactus', 'barrel', 'bird', 'sign'], 'low'),
  S('Rainy Bookshop Street', 0, ['#5a6b7d', '#a8b6bf'], '#4a5866', '#3d4a55', '#f2b64f', ['house', 'lamp', 'umbrella', 'sign', 'cat'], 'none'),
  S('Pumpkin Patch',         0, ['#f2a65a', '#7a4a7e'], '#8a5a3b', '#6b4a2f', '#ff8c42', ['pumpkin', 'tree', 'sign', 'bird', 'barrel'], 'low'),
  S('Space Dock Nine',       1, ['#10162e', '#2a3a6e'], '#1c2747', '#2e3a5e', '#6ee7ff', ['rocket', 'star', 'sign', 'barrel', 'lamp'], 'moon'),
  S('Bamboo Grove',          1, ['#bfe3c0', '#f4f9e0'], '#7fb069', '#5a8a4f', '#f2e57a', ['bamboo', 'lantern', 'bird', 'flower', 'stone'], 'high'),
  S('Canal of Masks',        1, ['#f7d9a8', '#f2a65a'], '#c97b5a', '#3f7d8c', '#a8324a', ['house', 'boat', 'lamp', 'mask', 'bird'], 'low'),
  S('Bakery Window',         1, ['#fdeeda', '#f7c8a0'], '#e8a87c', '#c97b5a', '#a8324a', ['cake', 'sign', 'lamp', 'cat', 'flower'], 'high'),
  S('Lighthouse Cove',       1, ['#35507a', '#f28c6b'], '#2c4266', '#274b5e', '#ffe9a8', ['lighthouse', 'boat', 'rock', 'bird', 'shell'], 'low'),
  S('Mushroom Forest',       1, ['#3a5a4a', '#a8c69f'], '#2c4a3a', '#4a6b4f', '#ff6b57', ['mushroom', 'tree', 'flower', 'stone', 'bird'], 'none'),
  S('Midnight Train Yard',   1, ['#232946', '#5a4a7a'], '#2e3352', '#3a3f5e', '#ffd166', ['train', 'lamp', 'sign', 'barrel', 'star'], 'moon'),
  S('Snow Globe Town',       1, ['#c9d9ec', '#ffffff'], '#a8bedd', '#f4f8fc', '#d64541', ['house', 'pine', 'lamp', 'snowman', 'star'], 'high'),
  S('Balloon Fair',          2, ['#8ec9e8', '#fdf3d8'], '#a8c69f', '#7fb069', '#ff6b57', ['balloon', 'tent', 'kite', 'cloud', 'bird'], 'high'),
  S('Aquarium Hall',         2, ['#0e4a63', '#1e7d96'], '#12566e', '#d8c898', '#ffb84f', ['fish', 'shell', 'weed', 'bubble', 'starfish'], 'none'),
  S('Clocktower Square',     2, ['#e8d8b8', '#f7eeda'], '#c9a86b', '#a8895a', '#7a3b2e', ['clocktower', 'house', 'lamp', 'sign', 'bird'], 'high'),
  S('Farm at Dawn',          2, ['#f7c873', '#fdeeda'], '#c9a86b', '#8aa84f', '#d64541', ['barn', 'tree', 'flower', 'sign', 'bird'], 'low'),
  S('Smugglers Cove',        2, ['#2b4a5e', '#e8a87c'], '#33566b', '#e0c898', '#ffd166', ['boat', 'barrel', 'palm', 'rock', 'lantern'], 'low'),
  S('Zen Garden',            2, ['#e8e4d8', '#f7f4ea'], '#c9c2ae', '#d8d2c0', '#a8324a', ['stone', 'bamboo', 'lantern', 'flower', 'bird'], 'high'),
  S('Circus Midway',         2, ['#7a3b5e', '#f2a65a'], '#5e2c4a', '#8a4a5e', '#ffd166', ['tent', 'balloon', 'sign', 'lamp', 'star'], 'moon'),
  S('Observatory Hill',      2, ['#141c38', '#3a4a7d'], '#1e2a4a', '#2c3a5e', '#ffe9a8', ['observatory', 'star', 'pine', 'lamp', 'moonrock'], 'moon'),
];

export const TIER_NAMES = ['Gentle', 'Keen', 'Master'];
// Seconds on the clock and how loud a mutation is, per tier.
export const TIER_RULES = [
  { seconds: 150, par: 75,  scaleDelta: 0.42, slide: 26 },
  { seconds: 135, par: 70,  scaleDelta: 0.32, slide: 20 },
  { seconds: 120, par: 65,  scaleDelta: 0.24, slide: 15 },
];

export const MODES = {
  story:  { label: 'Story 24',     seconds: null, blinkCharges: Infinity, hintCost: 150 },
  sprint: { label: 'Sprint 90s',   seconds: 90,   blinkCharges: Infinity, hintCost: 150 },
  zen:    { label: 'Zen',          seconds: 0,    blinkCharges: Infinity, hintCost: 0 },
  master: { label: 'Blink Master', seconds: null, blinkCharges: 3,        hintCost: 300 },
};
