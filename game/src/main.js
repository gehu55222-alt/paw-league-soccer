// Boot and game loop: wires input, match, renderer and sound together,
// handles the menu choices, and exposes a small state readout on the page
// so headless play-tests can prove a match runs, scores and ends.

import { DIFFICULTIES, MATCH_LENGTHS } from './config.js';
import { createInput } from './input.js';
import { createMatch, startMatch, updateMatch } from './match.js';
import { drawStadium } from './render.js';
import { drawActors } from './renderActors.js';
import { drawHud } from './hud.js';
import { stageShot } from './shots.js';
import {
  bounceSound, cheerSound, ensureAudio, kickSound, postSound,
  setCrowdExcitement, toggleMute, uiClick, whistleSound,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || undefined;
const demo = params.has('demo');
const shot = params.get('shot');

const menu = { difficulty: 1, lengthIndex: 1 };
let state = createMatch({ seed, demo, difficulty: menu.difficulty, lengthIndex: menu.lengthIndex });
if (shot) stageShot(state, shot);

function newMatch(toMenu) {
  state = createMatch({ seed, demo, difficulty: menu.difficulty, lengthIndex: menu.lengthIndex });
  if (!toMenu) startMatch(state);
}

function playEvents(events) {
  for (const event of events) {
    if (event === 'kick' || event === 'collect' || event === 'steal') kickSound(0.25);
    else if (event === 'shot') kickSound(0.9);
    else if (event === 'post') postSound();
    else if (event === 'bounce' || event === 'block') bounceSound();
    else if (event === 'save') cheerSound(false);
    else if (event === 'cheer') cheerSound(false);
    else if (event === 'cheerBig') cheerSound(true);
    else if (event === 'whistle1') whistleSound(1);
    else if (event === 'whistle2') whistleSound(2);
    else if (event === 'whistle3') whistleSound(3);
  }
}

function handleMenuKeys() {
  if (input.consumePress('Digit1')) { menu.difficulty = 0; uiClick(); }
  if (input.consumePress('Digit2')) { menu.difficulty = 1; uiClick(); }
  if (input.consumePress('Digit3')) { menu.difficulty = 2; uiClick(); }
  if (input.consumePress('ArrowLeft') || input.consumePress('KeyA')) {
    menu.lengthIndex = (menu.lengthIndex + MATCH_LENGTHS.length - 1) % MATCH_LENGTHS.length;
    uiClick();
  }
  if (input.consumePress('ArrowRight') || input.consumePress('KeyD')) {
    menu.lengthIndex = (menu.lengthIndex + 1) % MATCH_LENGTHS.length;
    uiClick();
  }
  if (input.consumePress('ArrowUp') || input.consumePress('KeyW')) {
    menu.difficulty = (menu.difficulty + DIFFICULTIES.length - 1) % DIFFICULTIES.length;
    uiClick();
  }
  if (input.consumePress('ArrowDown') || input.consumePress('KeyS')) {
    menu.difficulty = (menu.difficulty + 1) % DIFFICULTIES.length;
    uiClick();
  }
  if (input.consumePress('Enter') || input.consumePress('Space')
    || input.consumePress('MouseLeft') || input.consumePress('TouchTap')) {
    ensureAudio();
    newMatch(false);
  }
}

function handleGlobalKeys() {
  if (input.consumePress('KeyM')) toggleMute();
  if (state.phase === 'menu') return handleMenuKeys();
  if (input.consumePress('KeyP') && state.phase === 'play') state.paused = !state.paused;
  if (input.consumePress('KeyR')) { ensureAudio(); newMatch(false); }
  if (input.consumePress('Escape')) newMatch(true);
  if (state.phase === 'fulltime'
    && (input.consumePress('Enter') || input.consumePress('MouseLeft') || input.consumePress('TouchTap'))) {
    ensureAudio();
    newMatch(false);
  }
}

canvas.addEventListener('pointerdown', () => ensureAudio());

let lastTime = performance.now();
let elapsed = 0;
let readoutTimer = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  dt = Math.min(dt, 1 / 20);
  elapsed += dt;
  input.update();
  handleGlobalKeys();
  if (!shot) updateMatch(state, input, dt);
  else updateShotScene(dt);
  playEvents(state.events);
  setCrowdExcitement(state.excitement);
  input.clearPresses();
  draw(dt);
  publishReadout(dt);
}

// Screenshot scenes still animate confetti, crowd and celebrations, but
// the staged moment itself holds still for the camera.
function updateShotScene(dt) {
  state.events.length = 0;
  for (let i = state.confetti.length - 1; i >= 0; i--) {
    const piece = state.confetti[i];
    piece.vy += 520 * dt;
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.rot += piece.vr * dt;
    if (piece.y > 730) {
      piece.y = 120 + Math.random() * 80;
      piece.vy = -60;
    }
  }
  for (const player of state.players) {
    player.anim += dt * 3;
    if (player.celebrate > 0) player.celebrate = Math.max(player.celebrate, 0.5);
  }
}

function draw() {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawStadium(ctx, state, elapsed);
  drawActors(ctx, state, elapsed);
  ctx.restore();
  drawHud(ctx, state, input, menu);
}

function publishReadout(dt) {
  readoutTimer -= dt;
  if (readoutTimer > 0) return;
  readoutTimer = 0.25;
  document.body.dataset.state = JSON.stringify({
    phase: state.phase,
    score: state.score,
    clock: Math.round(state.clock * 10) / 10,
    half: state.half,
    shots: [state.stats[0].shots, state.stats[1].shots],
    passes: [state.stats[0].passes, state.stats[1].passes],
    owner: state.ball.owner ? state.ball.owner.name : null,
  });
}

requestAnimationFrame(frame);
