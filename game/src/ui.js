// ui.js — hands and eyes: two canvases, the Blink Echo overlay, HUD,
// atlas, keyboard lens, synthesized chimes, and the showcase states the
// screenshots are taken from (?shot=1..4 renders real mid-hunt frames).

import { SCENES, TIER_NAMES, TIER_RULES, MODES } from './scenes.js';
import { buildScene, judgeClick, starsFor, seededRandom } from './engine.js';
import { paintBackdrop, paintMotif, paintMarker, paintCrosshairLens, PANEL_W, PANEL_H } from './paint.js';

const $ = (id) => document.getElementById(id);
const leftCtx = $('canvas-left').getContext('2d');
const rightCtx = $('canvas-right').getContext('2d');

const state = {
  mode: 'story',
  sceneIndex: 0,
  built: null,
  score: 0,
  streak: 0,
  mistakes: 0,
  hearts: 3,
  hintsUsed: 0,
  hintQuadrant: null,
  hintUntil: 0,
  secondsLeft: 150,
  secondsUsed: 0,
  running: true,
  paused: false,
  cleared: false,
  blinkHeld: false,
  blinkChargesLeft: Infinity,
  lens: { x: 300, y: 225, panel: 'left', visible: false },
  ripples: [],
  stars: loadStars(),
  lastTick: performance.now(),
};

function loadStars() {
  try { return JSON.parse(localStorage.getItem('echo-atelier-stars') || '{}'); }
  catch { return {}; }
}
function saveStars() {
  try { localStorage.setItem('echo-atelier-stars', JSON.stringify(state.stars)); } catch { /* private mode */ }
}

// ---------- sound: tiny synthesized chimes, no audio files ----------
let audio = null;
function chime(freq, when = 0, dur = 0.16, type = 'sine') {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime + when;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(audio.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* sound is a garnish, never a gate */ }
}
const soundFound = (streak) => { chime(660 + streak * 60); chime(990 + streak * 60, 0.07); };
const soundWrong = () => chime(160, 0, 0.22, 'triangle');
const soundClear = () => [523, 659, 784, 1046].forEach((f, i) => chime(f, i * 0.11, 0.3));

// ---------- scene lifecycle ----------
function startScene(index, keepScore = true) {
  state.sceneIndex = ((index % SCENES.length) + SCENES.length) % SCENES.length;
  state.built = buildScene(state.sceneIndex);
  state.mistakes = 0;
  state.hearts = 3;
  state.hintsUsed = 0;
  state.hintQuadrant = null;
  state.streak = 0;
  state.cleared = false;
  state.paused = false;
  state.running = true;
  state.secondsUsed = 0;
  const mode = MODES[state.mode];
  state.secondsLeft = mode.seconds === null
    ? TIER_RULES[state.built.scene.tier].seconds
    : mode.seconds;
  state.blinkChargesLeft = mode.blinkCharges;
  if (!keepScore) state.score = 0;
  hideBanner();
  say(`Seven things in the twin are lying in ${state.built.scene.name}. Click one.`);
  refreshHud();
  refreshAtlas();
}

function foundCount() { return state.built.differences.filter((d) => d.found).length; }
function remainCount() { return state.built.differences.length - foundCount(); }

function say(text, cls = '') {
  const el = $('message');
  el.textContent = text;
  el.className = cls;
}
function showBanner(text) { const b = $('banner'); b.textContent = text; b.hidden = false; }
function hideBanner() { $('banner').hidden = true; }

// ---------- rendering ----------
function drawPanel(ctx, motifs, isTwin, now) {
  const { scene } = state.built;
  // identical backdrop seed for both panels: only the motifs may differ
  paintBackdrop(ctx, scene, seededRandom(777 + state.sceneIndex * 131));
  for (const m of motifs) {
    if (m.vanished) continue;
    paintMotif(ctx, m);
    if (m.doubled) paintMotif(ctx, { ...m, x: m.x + 34 * m.s, y: m.y + 6, doubled: false });
  }
  if (!isTwin && state.blinkHeld) drawBlinkEcho(ctx, now);
  if (state.hintQuadrant && now < state.hintUntil) drawHintPulse(ctx, now);
  for (const d of state.built.differences) {
    if (d.found) paintMarker(ctx, d.x, d.y, d.r * 0.84, '#39c2a5', Math.sin(now / 300) * 1.6);
  }
  for (const r of state.ripples) {
    const age = (now - r.at) / 450;
    if (age > 1) continue;
    ctx.save();
    ctx.strokeStyle = r.good ? 'rgba(57,194,165,0.9)' : 'rgba(255,107,87,0.9)';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(r.x, r.y, 8 + age * 34, 0, 7); ctx.stroke();
    ctx.restore();
  }
  const lensHere = state.lens.visible &&
    ((isTwin && state.lens.panel === 'right') || (!isTwin && state.lens.panel === 'left'));
  if (lensHere) paintCrosshairLens(ctx, state.lens.x, state.lens.y);
  if (state.paused) {
    ctx.fillStyle = 'rgba(10,8,6,0.62)';
    ctx.fillRect(0, 0, PANEL_W, PANEL_H);
    ctx.fillStyle = '#f4ead8';
    ctx.font = '34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('❚❚  PAUSED', PANEL_W / 2, PANEL_H / 2);
  }
}

// Blink Echo, the signature: while held, the twin flashes over the
// original four times a second. Everything honest stands still; only the
// seven lies appear to jump. Charges limit it in Blink Master mode.
function drawBlinkEcho(ctx, now) {
  const phase = Math.floor(now / 240) % 2;
  ctx.save();
  ctx.globalAlpha = phase ? 0.62 : 0.16;
  for (const m of state.built.twin) {
    if (m.vanished) continue;
    paintMotif(ctx, m);
    if (m.doubled) paintMotif(ctx, { ...m, x: m.x + 34 * m.s, y: m.y + 6, doubled: false });
  }
  ctx.restore();
  ctx.save();
  ctx.fillStyle = 'rgba(23,16,10,0.82)';
  ctx.beginPath(); ctx.roundRect(148, 14, 304, 38, 19); ctx.fill();
  ctx.strokeStyle = '#f2b64f'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('◎ BLINK ECHO — only lies move', PANEL_W / 2, 39);
  ctx.restore();
}

function drawHintPulse(ctx, now) {
  const q = state.hintQuadrant;
  const x = (q % 2) * (PANEL_W / 2), y = Math.floor(q / 2) * (PANEL_H / 2);
  ctx.save();
  ctx.fillStyle = `rgba(242,182,79,${0.10 + 0.07 * Math.sin(now / 160)})`;
  ctx.fillRect(x, y, PANEL_W / 2, PANEL_H / 2);
  ctx.strokeStyle = 'rgba(242,182,79,0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 9]);
  ctx.strokeRect(x + 5, y + 5, PANEL_W / 2 - 10, PANEL_H / 2 - 10);
  ctx.restore();
}

function frame(now) {
  const dt = Math.min(0.1, (now - state.lastTick) / 1000);
  state.lastTick = now;
  if (state.running && !state.paused && !state.cleared && state.secondsLeft > 0) {
    state.secondsLeft -= dt;
    state.secondsUsed += dt;
    if (state.secondsLeft <= 0) { state.secondsLeft = 0; onTimeOut(); }
    refreshClock();
  }
  state.ripples = state.ripples.filter((r) => now - r.at < 500);
  drawPanel(leftCtx, state.built.original, false, now);
  drawPanel(rightCtx, state.built.twin, true, now);
  requestAnimationFrame(frame);
}

// ---------- HUD / atlas ----------
function refreshClock() {
  const s = Math.ceil(state.secondsLeft);
  $('clock').textContent = state.mode === 'zen'
    ? '∞ zen'
    : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const total = MODES[state.mode].seconds === null
    ? TIER_RULES[state.built.scene.tier].seconds
    : (MODES[state.mode].seconds || 1);
  $('timer-fill').style.width = `${Math.max(0, Math.min(100, (state.secondsLeft / total) * 100))}%`;
}

function refreshHud() {
  const { scene } = state.built;
  $('scene-no').textContent = `${state.sceneIndex + 1} / ${SCENES.length}`;
  $('scene-name').textContent = scene.name;
  $('scene-tier').textContent =
    `${TIER_NAMES[scene.tier]} tier · find 7 · par ${TIER_RULES[scene.tier].par}s`;
  $('found-count').textContent = foundCount();
  $('remain-count').textContent = remainCount();
  $('pips').innerHTML = state.built.differences
    .map((d) => `<i class="${d.found ? 'on' : ''}"></i>`).join('');
  $('hearts').innerHTML =
    `${'♥'.repeat(state.hearts)}${'♡'.repeat(3 - state.hearts)} ` +
    `<span id="mistakes">${state.mistakes} mistake${state.mistakes === 1 ? '' : 's'}</span>`;
  $('score').textContent = state.score.toLocaleString('en-US');
  $('combo').textContent =
    `combo ×${1 + Math.min(4, state.streak)} · streak ${state.streak}` +
    (state.hintsUsed ? ` · ${state.hintsUsed} hint${state.hintsUsed > 1 ? 's' : ''}` : '');
  $('blink-charges').textContent =
    state.blinkChargesLeft === Infinity ? '∞' : `${state.blinkChargesLeft} left`;
  refreshClock();
}

function refreshAtlas() {
  const grid = $('atlas-grid');
  grid.innerHTML = '';
  SCENES.forEach((scene, i) => {
    const b = document.createElement('button');
    const stars = state.stars[i] || 0;
    b.textContent = stars ? `${i + 1}${'★'.repeat(stars)}` : `${i + 1}`;
    b.title = `${scene.name} — ${TIER_NAMES[scene.tier]}${stars ? `, ${stars} star${stars > 1 ? 's' : ''}` : ''}`;
    b.className = [i === state.sceneIndex ? 'cur' : '', stars ? 'done' : ''].join(' ');
    b.addEventListener('click', () => startScene(i));
    grid.appendChild(b);
  });
  const total = Object.values(state.stars).reduce((a, b) => a + b, 0);
  $('atlas-note').textContent =
    `★ clear · ★★ no hints · ★★★ flawless under par — ${total} / 72 stars earned`;
}

// ---------- the hunt ----------
function markAt(x, y) {
  if (state.paused || state.cleared) return;
  const hit = judgeClick(state.built.differences, x, y);
  state.ripples.push({ x, y, at: performance.now(), good: !!hit });
  if (hit) {
    hit.found = true;
    state.streak += 1;
    const gained = 100 * (1 + Math.min(4, state.streak - 1)) +
      (state.mode === 'sprint' ? 25 : 0);
    state.score += gained;
    soundFound(state.streak);
    if (remainCount() === 0) return onSceneCleared();
    say(`Found — ${hit.label}. +${gained} · ${remainCount()} still lying.`, 'good');
  } else {
    state.mistakes += 1;
    state.streak = 0;
    state.hearts -= 1;
    if (state.mode !== 'zen') state.secondsLeft = Math.max(0, state.secondsLeft - 5);
    soundWrong();
    if (state.hearts <= 0) {
      say('Three hearts spent — the atelier repaints the scene. Same seven lies.', 'bad');
      const keep = state.score;
      setTimeout(() => { startScene(state.sceneIndex); state.score = keep; refreshHud(); }, 900);
    } else {
      say(`That one is honest. −5s, ${state.hearts} heart${state.hearts === 1 ? '' : 's'} left.`, 'bad');
    }
  }
  refreshHud();
}

function onSceneCleared() {
  state.cleared = true;
  const par = TIER_RULES[state.built.scene.tier].par;
  const stars = starsFor({
    mistakes: state.mistakes, hintsUsed: state.hintsUsed,
    secondsUsed: state.secondsUsed, par,
  });
  const timeBonus = state.mode === 'zen' ? 0 : Math.ceil(state.secondsLeft) * 4;
  state.score += timeBonus;
  state.stars[state.sceneIndex] = Math.max(state.stars[state.sceneIndex] || 0, stars);
  saveStars();
  soundClear();
  showBanner(`✦ ${state.built.scene.name} cleared — ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} ✦`);
  say(`All 7 found in ${Math.round(state.secondsUsed)}s (par ${par}s) · time bonus +${timeBonus}. ` +
    `Press N for scene ${state.sceneIndex + 2 > SCENES.length ? 1 : state.sceneIndex + 2} of 24.`, 'good');
  refreshHud();
  refreshAtlas();
}

function onTimeOut() {
  if (state.cleared) return;
  state.running = false;
  showBanner('⏳ Time — the lies keep this one');
  say(`${foundCount()} of 7 found. Press R to repaint and hunt again, or N to move on.`, 'bad');
}

function useHint() {
  if (state.paused || state.cleared) return;
  const left = state.built.differences.filter((d) => !d.found);
  if (!left.length) return;
  const d = left[Math.floor(Math.random() * left.length)];
  state.hintQuadrant = (d.x >= PANEL_W / 2 ? 1 : 0) + (d.y >= PANEL_H / 2 ? 2 : 0);
  state.hintUntil = performance.now() + 2600;
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - MODES[state.mode].hintCost);
  state.streak = 0;
  chime(880, 0, 0.2);
  say(`A lie hides in the pulsing quadrant. −${MODES[state.mode].hintCost} pts.`);
  refreshHud();
}

function setBlink(on) {
  if (on && !state.blinkHeld) {
    if (state.blinkChargesLeft <= 0) {
      say('No Blink Echo charges left in Blink Master — eyes only now.', 'bad');
      return;
    }
    if (state.blinkChargesLeft !== Infinity) state.blinkChargesLeft -= 1;
  }
  state.blinkHeld = on;
  $('btn-blink').classList.toggle('live', on);
  refreshHud();
}

// ---------- input ----------
function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * PANEL_W,
    y: ((event.clientY - rect.top) / rect.height) * PANEL_H,
  };
}
for (const [canvas, panel] of [[$('canvas-left'), 'left'], [$('canvas-right'), 'right']]) {
  canvas.addEventListener('pointerdown', (e) => {
    const p = canvasPoint(canvas, e);
    state.lens = { ...p, panel, visible: true };
    markAt(p.x, p.y);
  });
}

$('btn-hint').addEventListener('click', useHint);
$('btn-pause').addEventListener('click', togglePause);
$('btn-restart').addEventListener('click', () => startScene(state.sceneIndex));
$('btn-next').addEventListener('click', () => startScene(state.sceneIndex + 1));
const blinkBtn = $('btn-blink');
blinkBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); setBlink(true); });
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) {
  blinkBtn.addEventListener(ev, () => setBlink(false));
}
document.querySelectorAll('#modes .mode').forEach((b) => {
  b.addEventListener('click', () => {
    state.mode = b.dataset.mode;
    document.querySelectorAll('#modes .mode').forEach((x) =>
      x.classList.toggle('on', x === b));
    startScene(state.sceneIndex);
    say(`${MODES[state.mode].label}: ${modeBlurb(state.mode)}`);
  });
});
function modeBlurb(mode) {
  return {
    story: 'all 24 scenes in order, tier clock, unlimited Blink Echo.',
    sprint: '90 seconds a scene, +25 per find, streaks pay double.',
    zen: 'no clock, no penalties — study the paintings.',
    master: 'only 3 Blink Echo charges a scene, hints cost 300.',
  }[mode];
}
function togglePause() {
  state.paused = !state.paused;
  $('btn-pause').textContent = state.paused ? '▶ Resume' : '❚❚ Pause';
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  const step = e.shiftKey ? 42 : 14;
  if (k === 'arrowleft') { state.lens.x = Math.max(10, state.lens.x - step); state.lens.visible = true; }
  else if (k === 'arrowright') { state.lens.x = Math.min(PANEL_W - 10, state.lens.x + step); state.lens.visible = true; }
  else if (k === 'arrowup') { state.lens.y = Math.max(10, state.lens.y - step); state.lens.visible = true; }
  else if (k === 'arrowdown') { state.lens.y = Math.min(PANEL_H - 10, state.lens.y + step); state.lens.visible = true; }
  else if (k === 'tab') { state.lens.panel = state.lens.panel === 'left' ? 'right' : 'left'; state.lens.visible = true; }
  else if (k === 'enter' || k === ' ') { if (!e.repeat) markAt(state.lens.x, state.lens.y); }
  else if (k === 'b') { if (!e.repeat) setBlink(true); }
  else if (k === 'h') useHint();
  else if (k === 'p') togglePause();
  else if (k === 'r') startScene(state.sceneIndex);
  else if (k === 'n') startScene(state.sceneIndex + 1);
  else return;
  e.preventDefault();
});
window.addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === 'b') setBlink(false);
});

// ---------- showcase states for screenshots (?shot=1..4) ----------
// Real mid-hunt frames: a scene part-solved, markers on the found lies,
// several still hiding, the counter mid-count. Nothing is mocked up —
// the same buildScene, painters and HUD the player gets.
function applyShowcase(shot) {
  const plans = {
    1: { scene: 0, found: 3, score: 1450, streak: 3, left: 96, stars: {} },
    2: { scene: 10, found: 2, score: 2900, streak: 2, left: 71, blink: true,
         stars: { 0: 3, 1: 2, 2: 3, 3: 2, 4: 3, 5: 2, 6: 3, 7: 2, 8: 2, 9: 3 } },
    3: { scene: 16, found: 5, score: 5200, streak: 5, left: 44, hint: true,
         stars: { 0: 3, 1: 3, 2: 2, 3: 3, 4: 2, 5: 3, 6: 2, 7: 3, 8: 3, 9: 2, 10: 3, 11: 2, 12: 3, 13: 2, 14: 3, 15: 2 } },
    4: { scene: 23, found: 4, score: 9100, streak: 4, left: 58, mistakes: 1,
         stars: Object.fromEntries(SCENES.map((_, i) => [i, i % 3 === 0 ? 3 : 2])) },
  };
  const plan = plans[shot];
  if (!plan) return;
  state.stars = plan.stars;
  startScene(plan.scene);
  state.built.differences.slice(0, plan.found).forEach((d) => { d.found = true; });
  state.score = plan.score;
  state.streak = plan.streak;
  state.secondsLeft = plan.left;
  state.secondsUsed = 54;
  state.mistakes = plan.mistakes || 0;
  state.hearts = 3 - state.mistakes;
  if (plan.blink) state.blinkHeld = true;
  if (plan.hint) {
    const d = state.built.differences.find((x) => !x.found);
    state.hintQuadrant = (d.x >= PANEL_W / 2 ? 1 : 0) + (d.y >= PANEL_H / 2 ? 2 : 0);
    state.hintUntil = performance.now() + 60000;
    state.hintsUsed = 1;
  }
  state.lens = { x: 430, y: 150, panel: 'right', visible: shot === 1 };
  say(`${plan.found} found, ${7 - plan.found} still lying in ${state.built.scene.name}` +
    (plan.blink ? ' — Blink Echo held: watch what jumps.' : '.'));
  refreshHud();
  refreshAtlas();
}

const shot = new URLSearchParams(location.search).get('shot');
startScene(0, false);
if (shot) applyShowcase(Number(shot));
requestAnimationFrame(frame);
