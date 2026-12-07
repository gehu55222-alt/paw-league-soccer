// Staged scenes for the entry screenshots. Each one puts the real match
// state into a moment worth showing — kickoff under the title, a charged
// shot rising toward goal, the goal celebration, and full time — then the
// normal renderer draws it. Nothing is composited or borrowed.

import { PITCH } from './config.js';
import { placeBall } from './ball.js';
import { resetPositions, steerPlayer } from './players.js';
import { spawnConfetti } from './match.js';

export function stageShot(state, shot) {
  state.phase = 'play';
  state.banner = null;
  if (shot === 'cover') return stageCover(state);
  if (shot === 'attack') return stageAttack(state);
  if (shot === 'goal') return stageGoal(state);
  if (shot === 'fulltime') return stageFullTime(state);
  return false;
}

function settle(state, seconds) {
  // Let the shape breathe so legs, tails and the crowd are mid-motion.
  for (let t = 0; t < seconds; t += 1 / 30) {
    for (const player of state.players) {
      steerPlayer(player, player.targetX || player.x, player.targetY || player.y, 1 / 30, false, 0.6);
    }
  }
}

function stageCover(state) {
  state.score = [0, 0];
  state.clock = 0;
  state.half = 1;
  state.attackDir = [1, -1];
  resetPositions(state, 0);
  placeBall(state.ball, PITCH.cx, PITCH.cy);
  state.ball.owner = state.players[4];
  state.controlled = state.players[4];
  state.excitement = 0.45;
  state.banner = { title: 'PAW LEAGUE', sub: 'Lanlan Rovers vs Nao Nao Athletic', t: 99 };
  settle(state, 0.4);
  return true;
}

function stageAttack(state) {
  state.score = [2, 1];
  state.clock = 67.4;
  state.half = 2;
  state.attackDir = [-1, 1];
  resetPositions(state, 1);
  const spots = [
    // Lanlan (crimson) defend the right goal this half and counter left.
    [1128, 380], [980, 250], [990, 520], [800, 330], [430, 352],
    [150, 380], [330, 240], [345, 528], [560, 452], [700, 300],
  ];
  state.players.forEach((player, i) => {
    player.x = spots[i][0];
    player.y = spots[i][1];
    player.targetX = player.x;
    player.targetY = player.y;
    player.dir = player.team === 0 ? Math.PI : 0;
    player.stamina = 0.55 + (i % 4) * 0.11;
  });
  const striker = state.players[4];
  striker.dir = Math.PI + 0.24;
  state.controlled = striker;
  state.charging = true;
  state.charge = 0.78;
  // The shot has just left the boot and is rising toward the top corner.
  placeBall(state.ball, 392, 338);
  state.ball.z = 44;
  state.ball.vx = -640;
  state.ball.vy = -120;
  state.ball.vz = 210;
  state.ball.shotBy = striker;
  state.ball.lastTouch = 0;
  state.ball.trail = [];
  for (let i = 0; i < 12; i++) {
    state.ball.trail.push({ x: 392 + i * 13, y: 338 + i * 2.4, z: 44 - i * 3.4 });
  }
  const keeper = state.players[5];
  keeper.dive = 0.5;
  keeper.diveDir = -1;
  state.excitement = 0.95;
  settle(state, 0.3);
  return true;
}

function stageGoal(state) {
  state.score = [3, 1];
  state.clock = 67.6;
  state.half = 2;
  state.attackDir = [-1, 1];
  resetPositions(state, 1);
  const spots = [
    [1128, 380], [960, 262], [975, 512], [720, 318], [300, 300],
    [150, 392], [345, 238], [360, 530], [585, 448], [705, 292],
  ];
  state.players.forEach((player, i) => {
    player.x = spots[i][0];
    player.y = spots[i][1];
    player.targetX = player.x;
    player.targetY = player.y;
    player.dir = player.team === 0 ? Math.PI : 0;
    if (player.team === 0) player.celebrate = 2.4;
  });
  placeBall(state.ball, PITCH.left - 16, PITCH.cy - 34);
  state.ball.lastTouch = 0;
  state.lastScorer = 0;
  state.phase = 'goal';
  state.phaseTimer = 3;
  state.banner = { title: 'GOAL!', sub: 'Lanlan scores for Lanlan Rovers · 3 - 1', t: 99 };
  state.excitement = 1;
  spawnConfetti(state, 300, 280, 80);
  spawnConfetti(state, PITCH.cx, 200, 50);
  settle(state, 0.5);
  return true;
}

function stageFullTime(state) {
  state.score = [3, 2];
  state.clock = 90;
  state.half = 2;
  state.attackDir = [-1, 1];
  resetPositions(state, 0);
  placeBall(state.ball, PITCH.cx, PITCH.cy);
  state.ball.owner = state.players[4];
  state.stats = [
    { shots: 11, onTarget: 6, passes: 84, tackles: 9, saves: 4, fouls: 2 },
    { shots: 9, onTarget: 5, passes: 77, tackles: 8, saves: 5, fouls: 3 },
  ];
  state.possessionTime = [54, 46];
  for (const player of state.players) {
    if (player.team === 0) player.celebrate = 3;
  }
  state.phase = 'fulltime';
  state.excitement = 1;
  spawnConfetti(state, PITCH.cx, 240, 120);
  settle(state, 0.5);
  return true;
}
