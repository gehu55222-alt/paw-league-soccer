// The actors: ten cats in readable kits with ears, tails, numbers and
// running legs, a panelled ball that grows as a shot rises, and the
// confetti that falls when the crowd gets its moment.

import { BALL_R, TEAMS } from './config.js';
import { clamp } from './random.js';

export function drawActors(ctx, state, time) {
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) drawShadow(ctx, player.x, player.y + 16, 17, 6);
  drawBallShadow(ctx, state.ball);
  drawBallTrail(ctx, state.ball);
  for (const player of sorted) drawCat(ctx, state, player, time);
  drawBall(ctx, state.ball);
  drawConfetti(ctx, state);
}

function drawShadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(0,30,8,0.32)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBallShadow(ctx, ball) {
  const lift = clamp(ball.z / 120, 0, 1);
  drawShadow(ctx, ball.x + lift * 14, ball.y + 9 + lift * 8, BALL_R * (1 - lift * 0.35), 4);
}

function drawBallTrail(ctx, ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (ball.owner || speed < 340) return;
  ball.trail.forEach((point, i) => {
    const t = i / ball.trail.length;
    ctx.fillStyle = 'rgba(255,255,255,' + (t * 0.28).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(point.x, point.y - point.z * 0.55, BALL_R * (0.4 + t * 0.55), 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawCat(ctx, state, player, time) {
  const team = TEAMS[player.team];
  const speed = Math.hypot(player.vx, player.vy);
  const runCycle = Math.sin(player.anim * 2.4);
  const bounce = Math.abs(Math.sin(player.anim * 2.4)) * clamp(speed / 60, 0, 3.4);
  const celebrateJump = player.celebrate > 0 ? Math.abs(Math.sin(time * 9 + player.slot)) * 13 : 0;
  const diveLean = player.dive > 0 ? player.diveDir * 0.85 : 0;

  ctx.save();
  ctx.translate(player.x, player.y - bounce - celebrateJump);
  ctx.rotate(diveLean);

  if (player === state.controlled && state.phase === 'play') {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 17 + bounce, 20, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(-7, -50);
    ctx.lineTo(7, -50);
    ctx.closePath();
    ctx.fill();
  }

  const facing = Math.cos(player.dir);
  const side = facing >= 0 ? 1 : -1;
  drawTail(ctx, team, player, side, time);
  drawLegs(ctx, team, runCycle, speed);
  drawKit(ctx, team, player);
  drawHead(ctx, team, player, side);
  ctx.restore();

  drawNamePlate(ctx, state, player);
}

function drawTail(ctx, team, player, side, time) {
  const wag = Math.sin(time * 5 + player.anim) * 5;
  ctx.strokeStyle = team.furDark;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-side * 9, 8);
  ctx.quadraticCurveTo(-side * 24, 2 + wag, -side * 27, -12 + wag);
  ctx.stroke();
  ctx.strokeStyle = team.muzzle;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-side * 26, -8 + wag);
  ctx.lineTo(-side * 27, -12 + wag);
  ctx.stroke();
}

function drawLegs(ctx, team, runCycle, speed) {
  const stride = clamp(speed / 26, 0, 9);
  ctx.strokeStyle = team.furDark;
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  for (const phase of [0, Math.PI]) {
    const swing = Math.sin(runCycle + phase) * stride;
    ctx.beginPath();
    ctx.moveTo(phase === 0 ? -5 : 5, 10);
    ctx.lineTo((phase === 0 ? -5 : 5) + swing, 19);
    ctx.stroke();
  }
  ctx.fillStyle = '#20242c';
  for (const phase of [0, Math.PI]) {
    const swing = Math.sin(runCycle + phase) * stride;
    ctx.beginPath();
    ctx.ellipse((phase === 0 ? -5 : 5) + swing + 2, 20, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKit(ctx, team, player) {
  // Shorts, then a shirt with a chest stripe and the squad number.
  ctx.fillStyle = team.shorts;
  roundRect(ctx, -10, 4, 20, 11, 4);
  ctx.fill();
  ctx.fillStyle = team.kit;
  roundRect(ctx, -12, -13, 24, 20, 7);
  ctx.fill();
  ctx.fillStyle = team.kitDark;
  ctx.fillRect(-12, -3, 24, 5);
  ctx.fillStyle = team.accent;
  ctx.fillRect(-12, -13, 24, 3.5);
  // Arms swing against the legs.
  const swing = Math.sin(player.anim * 2.4) * 4;
  ctx.strokeStyle = team.fur;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, -8);
  ctx.lineTo(-16, 2 + swing);
  ctx.moveTo(11, -8);
  ctx.lineTo(16, 2 - swing);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), 0, -7.5);
  if (player.role === 'GK') {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(-16, 3 + swing, 4.6, 0, Math.PI * 2);
    ctx.arc(16, 3 - swing, 4.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHead(ctx, team, player, side) {
  const hy = -22;
  // Ears with pink inners.
  for (const earSide of [-1, 1]) {
    ctx.fillStyle = team.fur;
    ctx.beginPath();
    ctx.moveTo(earSide * 8, hy - 6);
    ctx.lineTo(earSide * 11, hy - 17);
    ctx.lineTo(earSide * 2, hy - 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4a7b9';
    ctx.beginPath();
    ctx.moveTo(earSide * 7, hy - 8);
    ctx.lineTo(earSide * 9, hy - 14);
    ctx.lineTo(earSide * 4, hy - 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = team.fur;
  ctx.beginPath();
  ctx.arc(0, hy, 11.5, 0, Math.PI * 2);
  ctx.fill();
  // Tabby forehead stripes.
  ctx.strokeStyle = team.furDark;
  ctx.lineWidth = 2;
  for (const offset of [-4.5, 0, 4.5]) {
    ctx.beginPath();
    ctx.moveTo(offset, hy - 11);
    ctx.lineTo(offset * 0.8, hy - 6);
    ctx.stroke();
  }
  // White muzzle, pink nose, whiskers, eyes looking where the cat runs.
  ctx.fillStyle = team.muzzle;
  ctx.beginPath();
  ctx.ellipse(side * 3, hy + 5, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e56b8c';
  ctx.beginPath();
  ctx.ellipse(side * 6.5, hy + 2.5, 2.4, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.1;
  for (const wy of [3.5, 6]) {
    ctx.beginPath();
    ctx.moveTo(side * 5, hy + wy);
    ctx.lineTo(side * 15, hy + wy - 1.5);
    ctx.stroke();
  }
  ctx.fillStyle = '#1d2733';
  ctx.beginPath();
  ctx.arc(side * 4.6, hy - 2.5, 2.1, 0, Math.PI * 2);
  ctx.arc(side * -1.5, hy - 2.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  if (player.celebrate > 0) {
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(side * 4, hy + 5, 3.4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
}

function drawNamePlate(ctx, state, player) {
  const show = player === state.controlled || state.ball.owner === player || player.celebrate > 0;
  if (!show) return;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const width = ctx.measureText(player.name).width + 14;
  ctx.fillStyle = 'rgba(10,18,34,0.72)';
  roundRect(ctx, player.x - width / 2, player.y + 24, width, 17, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(player.name, player.x, player.y + 33);
  if (player === state.controlled) drawStamina(ctx, player);
}

function drawStamina(ctx, player) {
  const width = 44;
  ctx.fillStyle = 'rgba(10,18,34,0.72)';
  roundRect(ctx, player.x - width / 2, player.y + 43, width, 6, 3);
  ctx.fill();
  ctx.fillStyle = player.stamina > 0.3 ? '#06d6a0' : '#ef476f';
  roundRect(ctx, player.x - width / 2 + 1, player.y + 44, (width - 2) * player.stamina, 4, 2);
  ctx.fill();
}

export function drawBall(ctx, ball) {
  const lift = ball.z * 0.55;
  const radius = BALL_R * (1 + clamp(ball.z / 150, 0, 0.55));
  const x = ball.x;
  const y = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,50,0.45)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(ball.spin);
  ctx.fillStyle = '#20242c';
  pentagon(ctx, 0, 0, radius * 0.42);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    pentagon(ctx, Math.cos(angle) * radius * 0.92, Math.sin(angle) * radius * 0.92, radius * 0.34);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(x - radius * 0.34, y - radius * 0.38, radius * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function pentagon(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const angle = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawConfetti(ctx, state) {
  for (const piece of state.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.rot);
    ctx.fillStyle = piece.colour;
    ctx.globalAlpha = clamp(piece.life / 1.2, 0, 1);
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}
