// Team shape and decisions. Off the ball, cats hold a formation that slides
// with play, make runs when their team attacks, and press in pairs when it
// defends. On the ball, the computer carrier dribbles at space, passes out
// of pressure and shoots when the angle opens; both keepers track the ball
// along their line and come out for loose balls near the box.

import { PITCH } from './config.js';
import { kickBall } from './ball.js';
import { homeSpot, nearestPlayer } from './players.js';
import { clamp, dist, range } from './random.js';

export function attackGoalX(state, team) {
  return state.attackDir[team] > 0 ? PITCH.right : PITCH.left;
}

export function defendGoalX(state, team) {
  return state.attackDir[team] > 0 ? PITCH.left : PITCH.right;
}

function teamHasBall(state, team) {
  return state.ball.owner && state.ball.owner.team === team;
}

function shapeTarget(state, player) {
  const home = homeSpot(player.team, player.slot, state.attackDir[player.team]);
  const ball = state.ball;
  const attacking = teamHasBall(state, player.team);
  const dir = state.attackDir[player.team];
  // The whole block slides toward the ball; attacking pushes the line up,
  // defending drops it goal-side so there is always cover behind the press.
  let x = home.x + (ball.x - PITCH.cx) * 0.34 + dir * (attacking ? 66 : -34);
  let y = home.y + (ball.y - PITCH.cy) * 0.3;
  if (attacking && player.role === 'FW') {
    x += dir * 120;
    y = PITCH.cy + (player.y < PITCH.cy ? -92 : 92) + (ball.y - PITCH.cy) * 0.2;
  }
  if (attacking && player.role === 'MF') {
    x += dir * 40;
    y += ball.y < PITCH.cy ? 74 : -74;
  }
  if (!attacking && player.role === 'FW') {
    x = home.x + (ball.x - PITCH.cx) * 0.2;
    y = home.y + (ball.y - PITCH.cy) * 0.35;
  }
  return {
    x: clamp(x, PITCH.left + 24, PITCH.right - 24),
    y: clamp(y, PITCH.top + 26, PITCH.bottom - 26),
  };
}

function keeperTarget(state, player) {
  const ball = state.ball;
  const goalX = defendGoalX(state, player.team);
  const dir = state.attackDir[player.team];
  const ballDist = Math.abs(ball.x - goalX);
  // Step out as the ball nears, hug the line when it is far, and always
  // shade toward the side the ball is on so the near post is covered.
  const out = clamp(118 - ballDist * 0.09, 26, 92);
  const shade = clamp((ball.y - PITCH.cy) * 0.52, -PITCH.goalHalf + 12, PITCH.goalHalf - 12);
  const looseNear = !ball.owner && ballDist < 210 && Math.abs(ball.y - PITCH.cy) < 190;
  if (looseNear && ball.z < 26) {
    return { x: ball.x, y: ball.y, sprint: true };
  }
  return { x: goalX + dir * out, y: PITCH.cy + shade, sprint: ballDist < 330 };
}

// Decide where every computer-run cat is heading this tick.
export function planTeamShape(state, dt) {
  const ball = state.ball;
  for (const player of state.players) {
    if (player === state.controlled) continue;
    if (ball.owner === player) continue;
    player.think -= dt;
    if (player.think > 0) continue;
    player.think = 0.12 + state.rng() * 0.1;

    if (player.role === 'GK') {
      const target = keeperTarget(state, player);
      player.targetX = target.x;
      player.targetY = target.y;
      player.wantSprint = target.sprint;
      continue;
    }

    const carrier = ball.owner;
    const defending = carrier && carrier.team !== player.team;
    const loose = !carrier;
    const chaser = nearestPlayer(state, player.team, ball.x, ball.y, true);
    const second = secondNearest(state, player.team, ball.x, ball.y);

    if ((defending || loose) && player === chaser) {
      // First presser hunts the ball; against a carrier it aims a stride
      // goal-side so the tackle comes from the front, not through the back.
      const lead = defending ? 18 : 0;
      player.targetX = ball.x - state.attackDir[player.team] * lead;
      player.targetY = ball.y;
      player.wantSprint = dist(player.x, player.y, ball.x, ball.y) > 90;
    } else if (defending && player === second) {
      player.targetX = (ball.x + defendGoalX(state, player.team)) / 2;
      player.targetY = (ball.y + PITCH.cy) / 2;
      player.wantSprint = false;
    } else if (loose && ball.intendedFor === player) {
      player.targetX = ball.x + ball.vx * 0.22;
      player.targetY = ball.y + ball.vy * 0.22;
      player.wantSprint = true;
    } else {
      const target = shapeTarget(state, player);
      player.targetX = target.x;
      player.targetY = target.y;
      player.wantSprint = dist(player.x, player.y, target.x, target.y) > 260;
    }
  }
}

function secondNearest(state, team, x, y) {
  let first = null;
  let second = null;
  let firstD = Infinity;
  let secondD = Infinity;
  for (const player of state.players) {
    if (player.team !== team || player.role === 'GK') continue;
    const d = dist(player.x, player.y, x, y);
    if (d < firstD) {
      second = first; secondD = firstD;
      first = player; firstD = d;
    } else if (d < secondD) {
      second = player; secondD = d;
    }
  }
  return second;
}

// How open a teammate is: distance to the nearest opponent, capped.
function openness(state, player) {
  let nearest = Infinity;
  for (const other of state.players) {
    if (other.team === player.team) continue;
    nearest = Math.min(nearest, dist(player.x, player.y, other.x, other.y));
  }
  return Math.min(nearest, 260);
}

export function bestPassOption(state, carrier, forwardBias) {
  const dir = state.attackDir[carrier.team];
  let best = null;
  let bestScore = -Infinity;
  for (const mate of state.players) {
    if (mate.team !== carrier.team || mate === carrier || mate.role === 'GK') continue;
    const forward = (mate.x - carrier.x) * dir;
    const score = openness(state, mate) * 1.15 + forward * forwardBias
      - dist(carrier.x, carrier.y, mate.x, mate.y) * 0.22;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// One decision tick for a computer carrier: shoot, pass, or dribble on.
// Returns a short event name for sound and stats, or null to keep running.
export function aiCarrierDecision(state, carrier, skill) {
  const ball = state.ball;
  const dir = state.attackDir[carrier.team];
  const goalX = attackGoalX(state, carrier.team);
  const goalDist = dist(carrier.x, carrier.y, goalX, PITCH.cy);
  const pressure = nearestPlayer(state, 1 - carrier.team, carrier.x, carrier.y, true);
  const pressureDist = pressure ? dist(carrier.x, carrier.y, pressure.x, pressure.y) : 999;

  if (carrier.role === 'GK') {
    const mate = bestPassOption(state, carrier, 0.5);
    if (mate) {
      kickBall(ball, carrier, mate.x + dir * 30, mate.y, 0.52, 0.35);
      ball.intendedFor = mate;
      return 'pass';
    }
    return null;
  }

  const shootingRange = 252 * (0.8 + skill.finish * 0.35);
  if (goalDist < shootingRange && Math.abs(carrier.y - PITCH.cy) < 208) {
    const aimY = PITCH.cy + (carrier.y < PITCH.cy ? 1 : -1) * range(state.rng, 14, PITCH.goalHalf - 8);
    const power = clamp(0.5 + (1 - goalDist / shootingRange) * 0.42, 0.46, 0.94);
    const error = (1.15 - skill.finish) * range(state.rng, -58, 58);
    kickBall(ball, carrier, goalX + dir * 30, aimY + error, power, 0.45 + power * 0.4);
    ball.shotBy = carrier;
    state.stats[carrier.team].shots += 1;
    return 'shot';
  }

  if (pressureDist < 132 && state.rng() < 0.85) {
    const mate = bestPassOption(state, carrier, 0.65);
    if (mate && openness(state, mate) > 52) {
      const lead = 34;
      kickBall(ball, carrier, mate.x + Math.cos(mate.dir) * lead, mate.y + Math.sin(mate.dir) * lead, 0.42, 0.06);
      ball.intendedFor = mate;
      return 'pass';
    }
  }

  // Dribble: head for goal, veering away from the nearest presser and
  // cutting inside when wide, so attacks shape a move instead of running
  // in a straight line at the keeper.
  let tx = goalX;
  let ty = PITCH.cy + (carrier.y - PITCH.cy) * 0.45;
  if (pressure && pressureDist < 150) {
    ty += carrier.y < pressure.y ? -120 : 120;
    tx = carrier.x + dir * 190;
  }
  carrier.targetX = clamp(tx, PITCH.left + 20, PITCH.right - 20);
  carrier.targetY = clamp(ty, PITCH.top + 30, PITCH.bottom - 30);
  carrier.wantSprint = pressureDist > 120 && goalDist > 240;
  return null;
}

// A computer defender close enough to the carrier lunges in. Success is a
// clean steal; a mistimed lunge from behind gives away a free kick.
export function aiTackleAttempt(state, defender, skill) {
  const carrier = state.ball.owner;
  if (!carrier || carrier.team === defender.team) return null;
  if (defender.role === 'GK' || defender.tackleCd > 0) return null;
  const d = dist(defender.x, defender.y, carrier.x, carrier.y);
  if (d > 40) return null;
  defender.tackleCd = 1.15;
  const fromBehind = Math.cos(carrier.dir) * (defender.x - carrier.x)
    + Math.sin(carrier.dir) * (defender.y - carrier.y) < -12;
  const roll = state.rng();
  if (roll < 0.42 + skill.press * 0.32) {
    state.ball.owner = defender;
    state.ball.lastTouch = defender.team;
    carrier.stun = 0.45;
    return 'steal';
  }
  if (fromBehind && roll > 0.86) return 'foul';
  defender.stun = 0.5;
  return 'missed';
}
