// Ball physics: rolling friction, a height axis so shots rise and dip,
// spin for the drawn panels, post bounces, and the dribble glue that keeps
// the ball a boot's length ahead of its owner until a pass or shot lets go.

import { BALL_R, PITCH } from './config.js';
import { clamp } from './random.js';

export function createBall() {
  return {
    x: PITCH.cx,
    y: PITCH.cy,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    owner: null,
    lastTouch: 0,
    spin: 0,
    trail: [],
    looseTimer: 0,
    intendedFor: null,
    shotBy: null,
  };
}

export function placeBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.owner = null;
  ball.shotBy = null;
  ball.intendedFor = null;
  ball.trail.length = 0;
}

// Kick toward a point. power 0..1 sets pace; lift sends the ball up so a
// struck shot visibly rises over a sliding defender and dips at the goal.
export function kickBall(ball, from, tx, ty, power, lift) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const distLeft = Math.max(1, Math.hypot(dx, dy));
  const speed = 260 + power * 780;
  ball.vx = (dx / distLeft) * speed;
  ball.vy = (dy / distLeft) * speed;
  ball.vz = lift * (190 + power * 330);
  ball.owner = null;
  ball.lastTouch = from.team;
  ball.looseTimer = 0.16;
  ball.spin += power * 9;
}

export function updateBall(state, dt, events) {
  const ball = state.ball;
  if (ball.owner) {
    const owner = ball.owner;
    const lead = 24 + Math.hypot(owner.vx, owner.vy) * 0.045;
    const tx = owner.x + Math.cos(owner.dir) * lead;
    const ty = owner.y + Math.sin(owner.dir) * lead;
    const blend = clamp(dt * 13, 0, 1);
    ball.x += (tx - ball.x) * blend;
    ball.y += (ty - ball.y) * blend;
    ball.z = Math.max(0, ball.z - dt * 260);
    ball.vx = owner.vx;
    ball.vy = owner.vy;
    ball.spin += Math.hypot(owner.vx, owner.vy) * dt * 0.05;
    pushTrail(ball);
    return;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 980 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = Math.abs(ball.vz) > 150 ? -ball.vz * 0.42 : 0;
      if (ball.vz > 0) events.push('bounce');
      ball.vx *= 0.82;
      ball.vy *= 0.82;
    }
  }
  const friction = ball.z > 2 ? 0.12 : 0.85;
  const decay = Math.exp(-friction * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.045;
  if (ball.looseTimer > 0) ball.looseTimer -= dt;
  pushTrail(ball);
  bounceOffPosts(ball, events);
}

function pushTrail(ball) {
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();
}

// The four posts are small circles; a ball that clips one pings away,
// which is how near-misses stay dramatic instead of passing through.
function bounceOffPosts(ball, events) {
  if (ball.z > 46) return;
  const posts = [
    [PITCH.left, PITCH.cy - PITCH.goalHalf],
    [PITCH.left, PITCH.cy + PITCH.goalHalf],
    [PITCH.right, PITCH.cy - PITCH.goalHalf],
    [PITCH.right, PITCH.cy + PITCH.goalHalf],
  ];
  for (const [px, py] of posts) {
    const dx = ball.x - px;
    const dy = ball.y - py;
    const d = Math.hypot(dx, dy);
    if (d < BALL_R + 5 && d > 0.01) {
      const nx = dx / d;
      const ny = dy / d;
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        ball.vx -= 1.72 * dot * nx;
        ball.vy -= 1.72 * dot * ny;
        ball.x = px + nx * (BALL_R + 6);
        ball.y = py + ny * (BALL_R + 6);
        events.push('post');
      }
    }
  }
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}
