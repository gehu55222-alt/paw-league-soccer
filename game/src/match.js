// The match itself: clock, halves, score, restarts, goals, tackles, saves
// and the human player's boots. Rendering and sound only read this state;
// every rule that can change a result lives here so a headless simulation
// plays the same match the browser shows.

import { DIFFICULTIES, MATCH_LENGTHS, PITCH } from './config.js';
import { ballSpeed, createBall, kickBall, placeBall, updateBall } from './ball.js';
import { aiCarrierDecision, aiTackleAttempt, attackGoalX, bestPassOption, defendGoalX, planTeamShape } from './ai.js';
import { buildSquads, goalkeeper, nearestPlayer, resetPositions, steerPlayer } from './players.js';
import { clamp, dist, makeRng, range } from './random.js';

export function createMatch(options) {
  const opts = options || {};
  const state = {
    rng: makeRng(opts.seed || (Date.now() % 2147483647)),
    phase: opts.demo ? 'kickoff' : 'menu',
    phaseTimer: 1.1,
    paused: false,
    demo: Boolean(opts.demo),
    difficulty: DIFFICULTIES[opts.difficulty ?? 1],
    matchLength: MATCH_LENGTHS[opts.lengthIndex ?? 1],
    players: buildSquads(),
    ball: createBall(),
    score: [0, 0],
    clock: 0,
    half: 1,
    attackDir: [1, -1],
    controlled: null,
    charge: 0,
    charging: false,
    banner: null,
    restartTeam: 0,
    restartLabel: '',
    stats: [freshStats(), freshStats()],
    possessionTime: [0, 0],
    confetti: [],
    shake: 0,
    excitement: 0,
    events: [],
    lastScorer: null,
    aiTick: 0,
    switchCd: 0,
  };
  resetPositions(state, 0);
  giveBall(state, state.players[4]);
  state.controlled = state.demo ? null : state.players[4];
  return state;
}

function freshStats() {
  return { shots: 0, onTarget: 0, passes: 0, tackles: 0, saves: 0, fouls: 0 };
}

export function startMatch(state) {
  state.score = [0, 0];
  state.clock = 0;
  state.half = 1;
  state.attackDir = [1, -1];
  state.stats = [freshStats(), freshStats()];
  state.possessionTime = [0, 0];
  for (const player of state.players) player.stamina = 1;
  kickoff(state, 0, 'Kick off');
}

function kickoff(state, team, label) {
  resetPositions(state, team);
  placeBall(state.ball, PITCH.cx, PITCH.cy);
  giveBall(state, state.players[team * 5 + 4]);
  state.phase = 'kickoff';
  state.phaseTimer = 1.15;
  state.banner = { title: label, sub: '', t: 1.15 };
  if (!state.demo) state.controlled = nearestOutfield(state, 0, state.ball.x, state.ball.y);
  state.events.push('whistle1');
}

function giveBall(state, player) {
  state.ball.owner = player;
  state.ball.lastTouch = player.team;
  state.ball.shotBy = null;
  state.ball.intendedFor = null;
  state.ball.x = player.x + Math.cos(player.dir) * 24;
  state.ball.y = player.y + Math.sin(player.dir) * 24;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
}

function nearestOutfield(state, team, x, y) {
  return nearestPlayer(state, team, x, y, true);
}

export function clockText(state) {
  const totalSeconds = Math.floor(state.clock * 60);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
}

export function updateMatch(state, input, dt) {
  state.events.length = 0;
  updateConfetti(state, dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
  if (state.banner) {
    state.banner.t -= dt;
    if (state.banner.t <= 0) state.banner = null;
  }
  if (state.phase === 'menu' || state.phase === 'fulltime' || state.paused) {
    idlePlayers(state, dt);
    updateBall(state, dt, state.events);
    return;
  }

  if (state.phase === 'kickoff' || state.phase === 'halftime' || state.phase === 'goal' || state.phase === 'restart') {
    state.phaseTimer -= dt;
    planTeamShape(state, dt);
    moveComputerPlayers(state, dt, state.phase === 'goal' ? 0.35 : 0.7);
    if (state.phase === 'goal') celebrateScorers(state, dt);
    updateBall(state, dt, state.events);
    if (state.phaseTimer <= 0) {
      if (state.phase === 'goal') {
        if (state.clock >= 90) return fullTime(state);
        kickoff(state, 1 - state.lastScorer, 'Kick off');
      } else if (state.phase === 'halftime') {
        kickoff(state, 1, 'Second half');
      } else {
        state.phase = 'play';
        state.banner = null;
      }
    }
    return;
  }

  // Live play.
  state.clock += dt * (90 / state.matchLength);
  if (state.ball.owner) state.possessionTime[state.ball.owner.team] += dt;
  if (state.half === 1 && state.clock >= 45) return halfTime(state);
  if (state.clock >= 90) return fullTime(state);

  planTeamShape(state, dt);
  if (!state.demo) updateHuman(state, input, dt);
  updateComputerCarrier(state, dt);
  moveComputerPlayers(state, dt, 1);
  separatePlayers(state);
  updateBall(state, dt, state.events);
  collectLooseBall(state);
  computerTackles(state);
  checkBoundaries(state);
  updateExcitement(state, dt);
}

function idlePlayers(state, dt) {
  for (const player of state.players) {
    player.anim += dt * 2.2;
    if (player.celebrate > 0) player.celebrate -= dt;
  }
}

function celebrateScorers(state, dt) {
  for (const player of state.players) {
    if (player.team === state.lastScorer) player.celebrate = Math.max(player.celebrate, 0.4);
  }
  if (state.rng() < dt * 22) spawnConfetti(state, state.ball.x, state.ball.y, 3);
}

function halfTime(state) {
  state.half = 2;
  state.clock = 45;
  state.attackDir = [-1, 1];
  state.phase = 'halftime';
  state.phaseTimer = 2.6;
  state.banner = {
    title: 'Half time',
    sub: 'Lanlan ' + state.score[0] + ' - ' + state.score[1] + ' Nao Nao · teams swap ends',
    t: 2.6,
  };
  resetPositions(state, 1);
  placeBall(state.ball, PITCH.cx, PITCH.cy);
  giveBall(state, state.players[9]);
  state.events.push('whistle2');
}

function fullTime(state) {
  state.clock = 90;
  state.phase = 'fulltime';
  state.banner = null;
  const winner = state.score[0] === state.score[1] ? null : state.score[0] > state.score[1] ? 0 : 1;
  for (const player of state.players) {
    if (winner === null || player.team === winner) player.celebrate = 3;
  }
  spawnConfetti(state, PITCH.cx, PITCH.cy - 60, 130);
  state.events.push('whistle3', 'cheer');
}

function moveComputerPlayers(state, dt, paceScale) {
  for (const player of state.players) {
    if (player === state.controlled) continue;
    if (state.ball.owner === player && state.phase === 'play') {
      steerPlayer(player, player.targetX, player.targetY, dt, player.wantSprint, paceFor(state, player) * 0.94);
    } else if (state.phase === 'play' || state.phase === 'restart') {
      steerPlayer(player, player.targetX, player.targetY, dt, player.wantSprint, paceFor(state, player) * paceScale);
    } else {
      steerPlayer(player, player.x, player.y, dt, false, 0.4);
    }
  }
}

function paceFor(state, player) {
  if (player.team === 1) return state.difficulty.aiPace;
  return state.demo ? 0.97 : 1;
}

function separatePlayers(state) {
  const players = state.players;
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 27) {
        const push = ((27 - d) / d) * 0.5;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
      }
    }
  }
}

// ---- The human player's boots -------------------------------------------

function updateHuman(state, input, dt) {
  const ball = state.ball;
  if (state.switchCd > 0) state.switchCd -= dt;
  autoSwitch(state);
  const me = state.controlled;
  if (!me) return;

  const tx = me.x + input.moveX * 220;
  const ty = me.y + input.moveY * 220;
  const hasBall = ball.owner === me;
  steerPlayer(me, tx, ty, dt, input.sprint, hasBall ? 0.96 : 1.02);

  if (input.consumePress('KeyQ') || input.consumePress('Tab')) switchPlayer(state);

  if (hasBall) {
    if (input.consumePress('KeyJ') || input.consumePress('KeyZ') || input.consumePress('MouseLeft')) {
      humanPass(state, input, false);
    } else if (input.consumePress('KeyL') || input.consumePress('KeyC')) {
      humanPass(state, input, true);
    }
    if (input.shootHeld || input.buttons.shoot) {
      state.charging = true;
      state.charge = clamp(state.charge + dt / 0.75, 0, 1);
    } else if (state.charging) {
      humanShoot(state, input);
      state.charging = false;
      state.charge = 0;
    }
  } else {
    state.charging = false;
    state.charge = 0;
    if (input.consumePress('KeyJ') || input.consumePress('KeyZ') || input.consumePress('MouseLeft')) {
      humanTackle(state, false);
    }
    if (input.consumePress('KeyK') || input.consumePress('KeyX') || input.consumePress('MouseRight')) {
      humanTackle(state, true);
    }
  }
}

function autoSwitch(state) {
  const ball = state.ball;
  if (ball.owner && ball.owner.team === 0) {
    state.controlled = ball.owner.role === 'GK' ? nearestOutfield(state, 0, ball.x, ball.y) : ball.owner;
    return;
  }
  if (state.switchCd > 0) return;
  const nearest = nearestOutfield(state, 0, ball.x, ball.y);
  if (nearest && state.controlled
    && dist(nearest.x, nearest.y, ball.x, ball.y) + 70 < dist(state.controlled.x, state.controlled.y, ball.x, ball.y)) {
    state.controlled = nearest;
  }
}

function switchPlayer(state) {
  const mates = state.players.filter((p) => p.team === 0 && p.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, state.ball.x, state.ball.y) - dist(b.x, b.y, state.ball.x, state.ball.y));
  const index = mates.indexOf(state.controlled);
  state.controlled = mates[(index + 1) % mates.length];
  state.switchCd = 1.4;
}

function aimDirection(state, input, me) {
  if (Math.hypot(input.moveX, input.moveY) > 0.25) {
    return Math.atan2(input.moveY, input.moveX);
  }
  if (input.mouseSeen) return Math.atan2(input.mouseY - me.y, input.mouseX - me.x);
  return me.dir;
}

function humanPass(state, input, through) {
  const me = state.controlled;
  const aim = aimDirection(state, input, me);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of state.players) {
    if (mate.team !== 0 || mate === me || mate.role === 'GK') continue;
    const angle = Math.atan2(mate.y - me.y, mate.x - me.x);
    let gap = Math.abs(angle - aim);
    if (gap > Math.PI) gap = Math.PI * 2 - gap;
    const score = -gap * 260 - dist(me.x, me.y, mate.x, mate.y) * 0.24
      + (mate.x - me.x) * state.attackDir[0] * (through ? 0.5 : 0.18);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return;
  const dir = state.attackDir[0];
  const leadX = through ? best.x + dir * 130 : best.x + Math.cos(best.dir) * 26;
  const leadY = through ? best.y + (best.y < PITCH.cy ? 26 : -26) : best.y + Math.sin(best.dir) * 26;
  const distance = dist(me.x, me.y, leadX, leadY);
  kickBall(state.ball, me, leadX, leadY, clamp(0.24 + distance / 900, 0.3, 0.78), through ? 0.16 : 0.05);
  state.ball.intendedFor = best;
  state.stats[0].passes += 1;
  state.controlled = best;
  state.events.push('kick');
}

function humanShoot(state, input) {
  const me = state.controlled;
  const goalX = attackGoalX(state, 0);
  let aimY = PITCH.cy + (me.y < PITCH.cy ? 38 : -38);
  if (input.mouseSeen && Math.abs(input.mouseX - goalX) < 420) {
    aimY = clamp(input.mouseY, PITCH.cy - PITCH.goalHalf + 8, PITCH.cy + PITCH.goalHalf - 8);
  }
  const power = 0.42 + state.charge * 0.58;
  const wobble = state.charge > 0.92 ? range(state.rng, -30, 30) : range(state.rng, -7, 7);
  kickBall(state.ball, me, goalX + state.attackDir[0] * 34, aimY + wobble, power, 0.34 + state.charge * 0.55);
  state.ball.shotBy = me;
  state.stats[0].shots += 1;
  state.events.push('shot');
}

function humanTackle(state, slide) {
  const me = state.controlled;
  const carrier = state.ball.owner;
  me.tackleCd = slide ? 1.1 : 0.7;
  me.vx += Math.cos(me.dir) * (slide ? 330 : 190);
  me.vy += Math.sin(me.dir) * (slide ? 330 : 190);
  if (!carrier || carrier.team === 0) return;
  const d = dist(me.x, me.y, carrier.x, carrier.y);
  const reach = slide ? 58 : 42;
  if (d > reach) {
    me.stun = slide ? 0.65 : 0.3;
    return;
  }
  const fromBehind = Math.cos(carrier.dir) * (me.x - carrier.x)
    + Math.sin(carrier.dir) * (me.y - carrier.y) < -14;
  const roll = state.rng();
  if (roll < (slide ? 0.52 : 0.62) && !fromBehind) {
    giveBall(state, me);
    carrier.stun = 0.5;
    state.stats[0].tackles += 1;
    state.events.push('steal');
  } else if (fromBehind && roll > 0.55) {
    state.stats[0].fouls += 1;
    awardRestart(state, 1, carrier.x, carrier.y, 'Free kick', 'Foul by ' + me.name);
    state.events.push('whistle1');
  } else {
    me.stun = slide ? 0.7 : 0.4;
  }
}

// ---- Computer carrier and tackling ---------------------------------------

function updateComputerCarrier(state, dt) {
  state.aiTick -= dt;
  const carrier = state.ball.owner;
  if (!carrier || carrier === state.controlled) return;
  if (state.aiTick > 0) return;
  state.aiTick = 0.16 / (carrier.team === 1 ? state.difficulty.react : 0.85);
  const skill = carrier.team === 1 ? state.difficulty : DIFFICULTIES[1];
  const action = aiCarrierDecision(state, carrier, skill);
  if (action === 'pass') {
    state.stats[carrier.team].passes += 1;
    state.events.push('kick');
  }
  if (action === 'shot') state.events.push('shot');
}

function computerTackles(state) {
  const carrier = state.ball.owner;
  if (!carrier) return;
  for (const player of state.players) {
    if (player.team === carrier.team || player === state.controlled) continue;
    if (player.team === 0 && !state.demo) continue; // human team tackles by hand
    const skill = player.team === 1 ? state.difficulty : DIFFICULTIES[1];
    if (state.rng() > skill.press * 0.24) continue;
    const result = aiTackleAttempt(state, player, skill);
    if (result === 'steal') {
      state.stats[player.team].tackles += 1;
      state.events.push('steal');
      return;
    }
    if (result === 'foul') {
      state.stats[player.team].fouls += 1;
      awardRestart(state, carrier.team, carrier.x, carrier.y, 'Free kick', 'Foul by ' + player.name);
      state.events.push('whistle1');
      return;
    }
  }
}

// ---- Loose ball, saves, goals and restarts --------------------------------

function collectLooseBall(state) {
  const ball = state.ball;
  if (ball.owner || ball.looseTimer > 0 || ball.z > 34) return;
  const speed = ballSpeed(ball);
  for (const player of state.players) {
    const reach = player.role === 'GK' ? 42 : ball.intendedFor === player ? 32 : 25;
    if (dist(player.x, player.y, ball.x, ball.y) > reach) continue;
    if (ball.shotBy && ball.shotBy.team !== player.team && speed > 360) {
      if (player.role === 'GK') return keeperSave(state, player, speed);
      deflect(state, player);
      return;
    }
    if (speed > 660 && player.role !== 'GK') continue;
    giveBall(state, player);
    if (player.team === 0 && !state.demo && player.role !== 'GK') state.controlled = player;
    state.events.push('collect');
    return;
  }
}

function keeperSave(state, keeper, speed) {
  const ball = state.ball;
  const skill = keeper.team === 1 ? state.difficulty.keeper : 0.8;
  keeper.dive = 0.55;
  keeper.diveDir = ball.y < keeper.y ? -1 : 1;
  state.stats[keeper.team].saves += 1;
  if (state.rng() < skill * 0.55 && speed < 820) {
    giveBall(state, keeper);
    state.banner = { title: 'Saved!', sub: keeper.name + ' holds it', t: 1.1 };
  } else {
    const away = state.attackDir[keeper.team];
    ball.vx = away * range(state.rng, 240, 420);
    ball.vy = (ball.y < PITCH.cy ? -1 : 1) * range(state.rng, 190, 380);
    ball.vz = 150;
    ball.lastTouch = keeper.team;
    ball.shotBy = null;
    ball.looseTimer = 0.22;
    state.banner = { title: 'Parried!', sub: keeper.name + ' beats it away', t: 1.1 };
  }
  state.excitement = 1;
  state.events.push('save');
}

function deflect(state, player) {
  const ball = state.ball;
  ball.vx = -ball.vx * 0.32 + range(state.rng, -90, 90);
  ball.vy = -ball.vy * 0.32 + range(state.rng, -130, 130);
  ball.vz = 120;
  ball.lastTouch = player.team;
  ball.shotBy = null;
  ball.looseTimer = 0.18;
  player.stun = 0.35;
  state.events.push('block');
}

function checkBoundaries(state) {
  const ball = state.ball;
  if (state.phase !== 'play') return;
  const inMouth = Math.abs(ball.y - PITCH.cy) < PITCH.goalHalf - 4 && ball.z < 74;
  if ((ball.x < PITCH.left - 6 || ball.x > PITCH.right + 6) && inMouth) {
    return goalScored(state, ball.x > PITCH.cx ? 0 : 1, ball.x);
  }
  if (ball.owner) {
    // Dribbling over a line still counts: treat it as the ball leaving play.
    if (ball.y < PITCH.top - 4 || ball.y > PITCH.bottom + 4) {
      const team = 1 - ball.owner.team;
      return awardRestart(state, team, clamp(ball.x, PITCH.left + 30, PITCH.right - 30),
        ball.y < PITCH.cy ? PITCH.top + 16 : PITCH.bottom - 16, 'Throw-in', '');
    }
    return;
  }
  if (ball.y < PITCH.top - 8 || ball.y > PITCH.bottom + 8) {
    const team = 1 - ball.lastTouch;
    return awardRestart(state, team, clamp(ball.x, PITCH.left + 30, PITCH.right - 30),
      ball.y < PITCH.cy ? PITCH.top + 16 : PITCH.bottom - 16, 'Throw-in', '');
  }
  if (ball.x < PITCH.left - 10 || ball.x > PITCH.right + 10) {
    const defendingTeam = ball.x < PITCH.cx
      ? (state.attackDir[0] > 0 ? 0 : 1)
      : (state.attackDir[0] > 0 ? 1 : 0);
    if (ball.lastTouch === defendingTeam) {
      const cornerX = ball.x < PITCH.cx ? PITCH.left + 18 : PITCH.right - 18;
      const cornerY = ball.y < PITCH.cy ? PITCH.top + 18 : PITCH.bottom - 18;
      return awardRestart(state, 1 - defendingTeam, cornerX, cornerY, 'Corner', 'Swing it in!');
    }
    const keeper = goalkeeper(state, defendingTeam);
    const spotX = defendGoalX(state, defendingTeam) + state.attackDir[defendingTeam] * 64;
    awardRestart(state, defendingTeam, spotX, PITCH.cy, 'Goal kick', '');
    giveBall(state, keeper);
    keeper.x = spotX - state.attackDir[defendingTeam] * 24;
    keeper.y = PITCH.cy;
  }
}

function goalScored(state, scoringTeam, ballX) {
  // Which end it crossed decides the scorer when ends have swapped.
  const crossedRight = ballX > PITCH.cx;
  const scorer = state.attackDir[0] > 0
    ? (crossedRight ? 0 : 1)
    : (crossedRight ? 1 : 0);
  void scoringTeam;
  state.score[scorer] += 1;
  state.lastScorer = scorer;
  state.stats[scorer].onTarget += 1;
  state.phase = 'goal';
  state.phaseTimer = 2.5;
  const shooter = state.ball.shotBy;
  state.banner = {
    title: 'GOAL!',
    sub: (shooter ? shooter.name + ' scores for ' : '') + (scorer === 0 ? 'Lanlan Rovers' : 'Nao Nao Athletic')
      + ' · ' + state.score[0] + ' - ' + state.score[1],
    t: 3.1,
  };
  state.ball.vx *= 0.16;
  state.ball.vy *= 0.16;
  state.ball.owner = null;
  state.shake = 7;
  state.excitement = 1;
  spawnConfetti(state, state.ball.x, state.ball.y, 90);
  state.events.push('cheerBig');
}

function awardRestart(state, team, x, y, label, sub) {
  state.phase = 'restart';
  state.phaseTimer = 1.05;
  state.restartTeam = team;
  state.restartLabel = label;
  state.banner = { title: label, sub: sub || (team === 0 ? 'Lanlan ball' : 'Nao Nao ball'), t: 1.05 };
  placeBall(state.ball, clamp(x, PITCH.left + 14, PITCH.right - 14), clamp(y, PITCH.top + 14, PITCH.bottom - 14));
  const taker = label === 'Goal kick' ? goalkeeper(state, team) : nearestOutfield(state, team, x, y);
  taker.x = state.ball.x - state.attackDir[team] * 22;
  taker.y = state.ball.y;
  taker.dir = Math.atan2(PITCH.cy - taker.y, PITCH.cx - taker.x);
  // The taker waits at the spot: a stale chase target from before the
  // restart would walk the ball straight back over the line and loop
  // throw-ins forever, so the match could never end.
  taker.targetX = taker.x;
  taker.targetY = taker.y;
  taker.wantSprint = false;
  giveBall(state, taker);
  if (!state.demo && team === 0 && taker.role !== 'GK') state.controlled = taker;
  for (const player of state.players) player.think = 0;
  planTeamShape(state, 0.016);
}

function updateExcitement(state, dt) {
  const ball = state.ball;
  const nearGoal = Math.min(Math.abs(ball.x - PITCH.left), Math.abs(ball.x - PITCH.right)) < 300;
  const target = ball.shotBy ? 1 : nearGoal && ball.owner ? 0.62 : 0.18;
  state.excitement += (target - state.excitement) * clamp(dt * 2.4, 0, 1);
}

export function spawnConfetti(state, x, y, count) {
  const colours = ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#f7f3e8', '#c6283c', '#2456c8'];
  for (let i = 0; i < count; i++) {
    state.confetti.push({
      x: x + range(state.rng, -70, 70),
      y: y + range(state.rng, -30, 10),
      vx: range(state.rng, -170, 170),
      vy: range(state.rng, -330, -90),
      size: range(state.rng, 4, 9),
      rot: range(state.rng, 0, Math.PI * 2),
      vr: range(state.rng, -9, 9),
      colour: colours[Math.floor(state.rng() * colours.length)],
      life: range(state.rng, 1.4, 2.6),
    });
  }
  if (state.confetti.length > 420) state.confetti.splice(0, state.confetti.length - 420);
}

function updateConfetti(state, dt) {
  for (let i = state.confetti.length - 1; i >= 0; i--) {
    const piece = state.confetti[i];
    piece.life -= dt;
    piece.vy += 520 * dt;
    piece.vx *= Math.exp(-1.1 * dt);
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.rot += piece.vr * dt;
    if (piece.life <= 0 || piece.y > 730) state.confetti.splice(i, 1);
  }
}

export { bestPassOption };
