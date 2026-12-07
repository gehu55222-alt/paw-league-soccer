// The stadium: mown stripes, painted lines, nets, floodlit stands and a
// crowd of little cat heads that bounce when the match heats up. Drawn
// fresh each frame from state; the crowd pattern is precomputed once so
// the same faces sit in the same seats all match.

import { PITCH, TEAMS, VIEW } from './config.js';
import { makeRng } from './random.js';

const crowd = buildCrowd();

function buildCrowd() {
  const rng = makeRng(20261208);
  const faces = [];
  const furTones = ['#c98d4b', '#e08a3c', '#8a8f98', '#4a4038', '#e8dcc8', '#b5651d', '#6b7c8c'];
  const shirtTones = ['#c6283c', '#2456c8', '#ffd166', '#f7f3e8', '#06d6a0', '#ef476f'];
  function fill(x0, x1, y0, y1, stepX, stepY) {
    for (let y = y0; y < y1; y += stepY) {
      for (let x = x0; x < x1; x += stepX) {
        faces.push({
          x: x + rng() * 7,
          y: y + rng() * 5,
          r: 4.6 + rng() * 2.2,
          fur: furTones[Math.floor(rng() * furTones.length)],
          shirt: shirtTones[Math.floor(rng() * shirtTones.length)],
          phase: rng() * Math.PI * 2,
        });
      }
    }
  }
  fill(8, VIEW.width - 8, 66, 96, 17, 13); // far stand, under the scoreboard
  fill(8, VIEW.width - 8, 664, 712, 17, 13); // near stand
  fill(6, 84, 104, 656, 16, 15); // behind the left goal
  fill(1196, 1274, 104, 656, 16, 15); // behind the right goal
  return faces;
}

export function drawStadium(ctx, state, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#101d38');
  sky.addColorStop(0.16, '#16294d');
  sky.addColorStop(1, '#0b1526');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawFloodlights(ctx);
  drawCrowd(ctx, state, time);
  drawBoards(ctx);
  drawPitch(ctx);
  drawGoals(ctx);
}

function drawFloodlights(ctx) {
  for (const x of [70, 1210]) {
    ctx.strokeStyle = 'rgba(200,215,240,0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, 96);
    ctx.lineTo(x, 26);
    ctx.stroke();
    const glow = ctx.createRadialGradient(x, 22, 2, x, 22, 120);
    glow.addColorStop(0, 'rgba(255,246,200,0.85)');
    glow.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 120, -40, 240, 170);
    ctx.fillStyle = '#fff6c8';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(x + i * 13, 22, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCrowd(ctx, state, time) {
  const bounce = 1.2 + state.excitement * 5.2;
  const speed = 3.2 + state.excitement * 7;
  for (const face of crowd) {
    const y = face.y + Math.sin(time * speed + face.phase) * bounce * 0.32;
    ctx.fillStyle = face.shirt;
    ctx.fillRect(face.x - face.r * 0.85, y + face.r * 0.55, face.r * 1.7, face.r * 0.95);
    ctx.fillStyle = face.fur;
    ctx.beginPath();
    ctx.arc(face.x, y, face.r, 0, Math.PI * 2);
    ctx.fill();
    // Two little ears make every spectator unmistakably a cat.
    ctx.beginPath();
    ctx.moveTo(face.x - face.r * 0.8, y - face.r * 0.55);
    ctx.lineTo(face.x - face.r * 0.45, y - face.r * 1.35);
    ctx.lineTo(face.x - face.r * 0.1, y - face.r * 0.75);
    ctx.moveTo(face.x + face.r * 0.8, y - face.r * 0.55);
    ctx.lineTo(face.x + face.r * 0.45, y - face.r * 1.35);
    ctx.lineTo(face.x + face.r * 0.1, y - face.r * 0.75);
    ctx.fill();
  }
}

// Advertising boards around the pitch with the league's own sponsors.
function drawBoards(ctx) {
  const boards = [
    ['PAW LEAGUE', '#ffd166'], ['TUNA & CO', '#7fe3ff'], ['CATNIP COLA', '#ef476f'],
    ['SCRATCHPOSTS', '#06d6a0'], ['NINE LIVES BANK', '#f7f3e8'], ['YARN AIR', '#c9a7ff'],
  ];
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const boardW = PITCH.width / boards.length;
  boards.forEach(([label, colour], i) => {
    const x = PITCH.left + i * boardW;
    ctx.fillStyle = '#13233f';
    ctx.fillRect(x + 2, PITCH.top - 26, boardW - 4, 22);
    ctx.fillRect(x + 2, PITCH.bottom + 4, boardW - 4, 22);
    ctx.fillStyle = colour;
    ctx.fillText(label, x + boardW / 2, PITCH.top - 15);
    ctx.fillText(label, x + boardW / 2, PITCH.bottom + 15);
  });
}

function drawPitch(ctx) {
  // Mown stripes running across the pitch, lit from the floodlights.
  const stripes = 12;
  const stripeW = PITCH.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2e9e4f' : '#278a43';
    ctx.fillRect(PITCH.left + i * stripeW, PITCH.top, stripeW + 1, PITCH.height);
  }
  const light = ctx.createRadialGradient(PITCH.cx, PITCH.cy, 120, PITCH.cx, PITCH.cy, 780);
  light.addColorStop(0, 'rgba(255,255,230,0.13)');
  light.addColorStop(1, 'rgba(0,40,10,0.2)');
  ctx.fillStyle = light;
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  line(ctx, PITCH.cx, PITCH.top, PITCH.cx, PITCH.bottom);
  ctx.beginPath();
  ctx.arc(PITCH.cx, PITCH.cy, PITCH.centreR, 0, Math.PI * 2);
  ctx.stroke();
  dot(ctx, PITCH.cx, PITCH.cy, 4);

  for (const side of [-1, 1]) {
    const goalX = side < 0 ? PITCH.left : PITCH.right;
    const boxX = side < 0 ? PITCH.left : PITCH.right - PITCH.boxDepth;
    const sixX = side < 0 ? PITCH.left : PITCH.right - PITCH.sixDepth;
    ctx.strokeRect(boxX, PITCH.cy - PITCH.boxHalf, PITCH.boxDepth, PITCH.boxHalf * 2);
    ctx.strokeRect(sixX, PITCH.cy - PITCH.sixHalf, PITCH.sixDepth, PITCH.sixHalf * 2);
    dot(ctx, goalX - side * PITCH.spotDist, PITCH.cy, 4);
    ctx.beginPath();
    ctx.arc(goalX - side * PITCH.spotDist, PITCH.cy, 62,
      side < 0 ? -0.93 : Math.PI - 0.93, side < 0 ? 0.93 : Math.PI + 0.93, side > 0);
    ctx.stroke();
    // Corner arcs, quarter circles opening into the pitch.
    for (const cornerY of [PITCH.top, PITCH.bottom]) {
      const start = side < 0
        ? (cornerY === PITCH.top ? 0 : -Math.PI / 2)
        : (cornerY === PITCH.top ? Math.PI / 2 : Math.PI);
      ctx.beginPath();
      ctx.arc(goalX, cornerY, 14, start, start + Math.PI / 2);
      ctx.stroke();
    }
  }
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function dot(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Goals with a visible net box behind each line and chunky white posts.
function drawGoals(ctx) {
  for (const side of [-1, 1]) {
    const goalX = side < 0 ? PITCH.left : PITCH.right;
    const netX = side < 0 ? PITCH.left - PITCH.goalDepth : PITCH.right;
    const top = PITCH.cy - PITCH.goalHalf;
    const height = PITCH.goalHalf * 2;
    ctx.fillStyle = 'rgba(240,248,255,0.16)';
    ctx.fillRect(netX, top, PITCH.goalDepth, height);
    ctx.strokeStyle = 'rgba(240,248,255,0.4)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const x = netX + (PITCH.goalDepth / 5) * i;
      line(ctx, x, top, x, top + height);
    }
    for (let i = 1; i < 9; i++) {
      const y = top + (height / 9) * i;
      line(ctx, netX, y, netX + PITCH.goalDepth, y);
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(netX, top, PITCH.goalDepth, height);
    ctx.fillStyle = '#ffffff';
    for (const postY of [top, top + height]) {
      ctx.beginPath();
      ctx.arc(goalX, postY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,30,50,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    // Team colour ribbon on each goal frame.
    ctx.fillStyle = side < 0 ? TEAMS[0].kit : TEAMS[1].kit;
    ctx.fillRect(netX, top - 7, PITCH.goalDepth, 5);
  }
}
