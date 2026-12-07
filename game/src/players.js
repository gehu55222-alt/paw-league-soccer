// The ten cats: building both squads from the formation, steering a player
// toward a target with acceleration, and the stamina that makes sprinting
// a choice rather than a habit.

import { BASE_PACE, FORMATION, PITCH, PLAYER_R, SPRINT_BONUS, TEAMS } from './config.js';
import { clamp } from './random.js';

export function homeSpot(teamIndex, slot, attackDir) {
  void teamIndex;
  const spot = FORMATION[slot];
  // spot.x is measured from the team's own goal: a team attacking right
  // defends the left goal, so its keeper stands near the left line.
  const defendingLeft = attackDir > 0;
  const x = defendingLeft ? spot.x : 1 - spot.x;
  return {
    x: PITCH.left + x * PITCH.width,
    y: PITCH.top + spot.y * PITCH.height,
  };
}

export function buildSquads() {
  const players = [];
  TEAMS.forEach((team, teamIndex) => {
    FORMATION.forEach((slot, slotIndex) => {
      players.push({
        team: teamIndex,
        slot: slotIndex,
        role: slot.role,
        number: [1, 4, 5, 8, 9][slotIndex],
        name: team.names[slotIndex],
        x: PITCH.cx,
        y: PITCH.cy,
        vx: 0,
        vy: 0,
        dir: teamIndex === 0 ? 0 : Math.PI,
        pace: slot.pace,
        stamina: 1,
        anim: Math.random() * Math.PI * 2,
        tackleCd: 0,
        stun: 0,
        dive: 0,
        diveDir: 0,
        celebrate: 0,
        think: Math.random() * 0.2,
        targetX: PITCH.cx,
        targetY: PITCH.cy,
        wantSprint: false,
      });
    });
  });
  return players;
}

export function resetPositions(state, kickoffTeam) {
  for (const player of state.players) {
    const home = homeSpot(player.team, player.slot, state.attackDir[player.team]);
    player.x = home.x;
    player.y = home.y;
    player.vx = 0;
    player.vy = 0;
    player.stun = 0;
    player.dive = 0;
    player.dir = state.attackDir[player.team] > 0 ? 0 : Math.PI;
  }
  // The striker of the team kicking off stands over the ball at halfway.
  const striker = state.players[kickoffTeam * 5 + 4];
  striker.x = PITCH.cx - state.attackDir[kickoffTeam] * 26;
  striker.y = PITCH.cy;
  const playmaker = state.players[kickoffTeam * 5 + 3];
  playmaker.x = PITCH.cx - state.attackDir[kickoffTeam] * 92;
  playmaker.y = PITCH.cy + 58;
}

// Move one player toward (tx, ty). Returns the distance still to cover.
// Sprinting drains stamina; a tired cat jogs slower and recovers by easing
// off, which is what makes pressing in waves worthwhile.
export function steerPlayer(player, tx, ty, dt, sprint, paceScale) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const distLeft = Math.hypot(dx, dy);
  let speed = BASE_PACE * player.pace * paceScale;
  const tired = player.stamina < 0.22;
  if (tired) speed *= 0.78;
  if (sprint && player.stamina > 0.02 && distLeft > 24) {
    speed *= SPRINT_BONUS;
    player.stamina = clamp(player.stamina - dt * 0.16, 0, 1);
  } else {
    player.stamina = clamp(player.stamina + dt * 0.055, 0, 1);
  }
  if (player.stun > 0) {
    player.stun -= dt;
    speed *= 0.25;
  }
  const arrive = clamp(distLeft / 46, 0, 1);
  const wantVx = distLeft > 1 ? (dx / distLeft) * speed * arrive : 0;
  const wantVy = distLeft > 1 ? (dy / distLeft) * speed * arrive : 0;
  const blend = clamp(dt * 7.5, 0, 1);
  player.vx += (wantVx - player.vx) * blend;
  player.vy += (wantVy - player.vy) * blend;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = clamp(player.x, PITCH.left - 26, PITCH.right + 26);
  player.y = clamp(player.y, PITCH.top - 14, PITCH.bottom + 14);
  const moving = Math.hypot(player.vx, player.vy);
  if (moving > 26) {
    const targetDir = Math.atan2(player.vy, player.vx);
    let gap = targetDir - player.dir;
    while (gap > Math.PI) gap -= Math.PI * 2;
    while (gap < -Math.PI) gap += Math.PI * 2;
    player.dir += gap * clamp(dt * 11, 0, 1);
    player.anim += dt * moving * 0.055;
  }
  if (player.tackleCd > 0) player.tackleCd -= dt;
  if (player.dive > 0) player.dive -= dt;
  if (player.celebrate > 0) player.celebrate -= dt;
  return distLeft;
}

export function nearestPlayer(state, teamIndex, x, y, skipGoalkeeper) {
  let best = null;
  let bestDist = Infinity;
  for (const player of state.players) {
    if (player.team !== teamIndex) continue;
    if (skipGoalkeeper && player.role === 'GK') continue;
    const d = Math.hypot(player.x - x, player.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  return best;
}

export function teamPlayers(state, teamIndex) {
  return state.players.filter((p) => p.team === teamIndex);
}

export function goalkeeper(state, teamIndex) {
  return state.players[teamIndex * 5];
}

export { PLAYER_R };
