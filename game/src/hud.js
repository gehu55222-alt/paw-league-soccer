// Scoreboard, clock, banners, menu and full-time panel. Everything a
// screenshot needs to prove a complete match is happening lives here:
// both club names, the score, the minute, and which half it is.

import { DIFFICULTIES, MATCH_LENGTHS, TEAMS, VIEW } from './config.js';
import { clockText } from './match.js';
import { roundRect } from './renderActors.js';

export function drawHud(ctx, state, input, menu) {
  drawScoreboard(ctx, state);
  drawChargeBar(ctx, state);
  if (state.banner && state.phase !== 'menu') drawBanner(ctx, state);
  if (state.phase === 'menu') drawMenu(ctx, state, menu);
  if (state.phase === 'fulltime') drawFullTime(ctx, state);
  if (state.paused) drawPaused(ctx);
  drawFooterHints(ctx, state, input);
  if (input.touchActive && state.phase === 'play') drawTouchControls(ctx, input);
}

function drawScoreboard(ctx, state) {
  const width = 700;
  const x = VIEW.width / 2 - width / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(8,16,32,0.9)';
  roundRect(ctx, x, y, width, 56, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Kit swatches at the ends tie the colours on the pitch to the names.
  ctx.fillStyle = TEAMS[0].kit;
  roundRect(ctx, x + 12, y + 17, 22, 22, 5);
  ctx.fill();
  ctx.fillStyle = TEAMS[1].kit;
  roundRect(ctx, x + width - 34, y + 17, 22, 22, 5);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS[0].accent;
  ctx.fillText(TEAMS[0].name.toUpperCase(), x + 44, y + 29);
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS[1].accent;
  ctx.fillText(TEAMS[1].name.toUpperCase(), x + width - 44, y + 29);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 31px system-ui, sans-serif';
  ctx.fillText(state.score[0] + ' - ' + state.score[1], VIEW.width / 2, y + 22);

  // The clock sits inside the board under the score, half beside the minute.
  ctx.fillStyle = state.phase === 'fulltime' ? '#ff8fa3' : '#ffd166';
  ctx.font = '800 16px ui-monospace, monospace';
  const label = state.phase === 'fulltime' ? 'FULL TIME' : clockText(state) + ' · ' + (state.half === 1 ? '1st half' : '2nd half');
  ctx.fillText(label, VIEW.width / 2, y + 45);
}

function drawChargeBar(ctx, state) {
  if (!state.charging || !state.controlled) return;
  const me = state.controlled;
  const width = 74;
  ctx.fillStyle = 'rgba(8,16,32,0.8)';
  roundRect(ctx, me.x - width / 2, me.y - 66, width, 11, 5);
  ctx.fill();
  const gradient = ctx.createLinearGradient(me.x - width / 2, 0, me.x + width / 2, 0);
  gradient.addColorStop(0, '#06d6a0');
  gradient.addColorStop(0.7, '#ffd166');
  gradient.addColorStop(1, '#ef476f');
  ctx.fillStyle = gradient;
  roundRect(ctx, me.x - width / 2 + 2, me.y - 64, (width - 4) * state.charge, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHOT POWER', me.x, me.y - 74);
}

function drawBanner(ctx, state) {
  const banner = state.banner;
  const big = banner.title === 'GOAL!' || banner.title === 'Half time';
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (big) {
    ctx.fillStyle = 'rgba(8,16,32,0.55)';
    ctx.fillRect(0, 252, VIEW.width, 150);
    ctx.font = '900 92px system-ui, sans-serif';
    ctx.fillStyle = banner.title === 'GOAL!' ? '#ffd166' : '#ffffff';
    ctx.strokeStyle = 'rgba(8,16,32,0.9)';
    ctx.lineWidth = 8;
    ctx.strokeText(banner.title, VIEW.width / 2, 312);
    ctx.fillText(banner.title, VIEW.width / 2, 312);
    ctx.font = '700 25px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(banner.sub, VIEW.width / 2, 372);
  } else {
    ctx.font = '800 30px system-ui, sans-serif';
    const titleW = ctx.measureText(banner.title).width;
    ctx.font = '600 17px system-ui, sans-serif';
    const subW = banner.sub ? ctx.measureText(banner.sub).width : 0;
    const width = Math.max(titleW, subW) + 56;
    ctx.fillStyle = 'rgba(8,16,32,0.82)';
    roundRect(ctx, VIEW.width / 2 - width / 2, 116, width, banner.sub ? 64 : 44, 12);
    ctx.fill();
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(banner.title, VIEW.width / 2, banner.sub ? 137 : 139);
    if (banner.sub) {
      ctx.font = '600 17px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(banner.sub, VIEW.width / 2, 163);
    }
  }
  ctx.restore();
}

function drawMenu(ctx, state, menu) {
  ctx.fillStyle = 'rgba(6,12,26,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = 'rgba(8,16,32,0.95)';
  ctx.lineWidth = 9;
  ctx.strokeText('PAW LEAGUE', VIEW.width / 2, 168);
  ctx.fillText('PAW LEAGUE', VIEW.width / 2, 168);
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Lanlan Rovers  vs  Nao Nao Athletic · five-a-side cat football', VIEW.width / 2, 226);

  drawChoiceRow(ctx, 'Difficulty', DIFFICULTIES.map((d) => d.label), menu.difficulty, 292);
  drawChoiceRow(ctx, 'Match length', MATCH_LENGTHS.map((s) => (s / 60) + ' min'), menu.lengthIndex, 352);

  const pulse = 0.75 + Math.sin(performance.now() / 280) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillStyle = '#06d6a0';
  ctx.fillText('Press ENTER or click to kick off', VIEW.width / 2, 448);
  ctx.globalAlpha = 1;

  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const lines = [
    'Move WASD / arrows · Sprint SHIFT (watch stamina) · Switch player Q',
    'Pass J or left click · Through ball L · Hold K / right click to charge a shot',
    'Defending: J presses and tackles, K slides in — from behind is a foul',
    'Aim passes and shots with the mouse · P pause · M mute · R restart',
  ];
  lines.forEach((text, i) => ctx.fillText(text, VIEW.width / 2, 516 + i * 30));
}

function drawChoiceRow(ctx, label, options, selected, y) {
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'right';
  ctx.fillText(label, VIEW.width / 2 - 190, y);
  ctx.textAlign = 'center';
  options.forEach((option, i) => {
    const x = VIEW.width / 2 - 120 + i * 132;
    ctx.fillStyle = i === selected ? '#ffd166' : 'rgba(255,255,255,0.14)';
    roundRect(ctx, x - 58, y - 21, 116, 42, 10);
    ctx.fill();
    ctx.fillStyle = i === selected ? '#16233f' : '#ffffff';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(option, x, y + 1);
  });
}

function drawFullTime(ctx, state) {
  const winner = state.score[0] === state.score[1] ? null : state.score[0] > state.score[1] ? 0 : 1;
  ctx.fillStyle = 'rgba(6,12,26,0.58)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = 'rgba(8,16,32,0.95)';
  ctx.lineWidth = 8;
  const title = winner === null ? 'DRAW!' : TEAMS[winner].name.toUpperCase() + ' WIN!';
  ctx.strokeText(title, VIEW.width / 2, 190);
  ctx.fillText(title, VIEW.width / 2, 190);
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Lanlan ' + state.score[0] + ' - ' + state.score[1] + ' Nao Nao', VIEW.width / 2, 262);

  const possession = possessionShare(state);
  const rows = [
    ['Shots', state.stats[0].shots, state.stats[1].shots],
    ['Passes', state.stats[0].passes, state.stats[1].passes],
    ['Tackles won', state.stats[0].tackles, state.stats[1].tackles],
    ['Saves', state.stats[0].saves, state.stats[1].saves],
    ['Possession', possession[0] + '%', possession[1] + '%'],
  ];
  ctx.fillStyle = 'rgba(8,16,32,0.78)';
  roundRect(ctx, VIEW.width / 2 - 300, 308, 600, 218, 16);
  ctx.fill();
  ctx.font = '700 22px system-ui, sans-serif';
  rows.forEach(([label, home, away], i) => {
    const y = 336 + i * 38;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText(label, VIEW.width / 2, y);
    ctx.fillStyle = TEAMS[0].accent;
    ctx.fillText(String(home), VIEW.width / 2 - 190, y);
    ctx.fillStyle = TEAMS[1].accent;
    ctx.fillText(String(away), VIEW.width / 2 + 190, y);
  });

  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = '#06d6a0';
  ctx.fillText('Press ENTER for a rematch · ESC for the menu', VIEW.width / 2, 584);
}

function possessionShare(state) {
  const total = state.possessionTime[0] + state.possessionTime[1];
  if (total < 0.1) return [50, 50];
  const home = Math.round((state.possessionTime[0] / total) * 100);
  return [home, 100 - home];
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,12,26,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', VIEW.width / 2, 330);
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('P to resume · R to restart · ESC for the menu', VIEW.width / 2, 392);
}

function drawFooterHints(ctx, state, input) {
  if (state.phase !== 'play' && state.phase !== 'kickoff') return;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  const hint = input.touchActive
    ? 'Left thumb moves · PASS / SHOOT / SPRINT on the right'
    : 'WASD move · SHIFT sprint · J pass/tackle · hold K shoot · L through · Q switch';
  const right = state.difficulty.label + ' · P pause · M mute';
  ctx.fillStyle = 'rgba(8,16,32,0.82)';
  roundRect(ctx, 10, VIEW.height - 30, ctx.measureText(hint).width + 22, 24, 8);
  ctx.fill();
  roundRect(ctx, VIEW.width - ctx.measureText(right).width - 32, VIEW.height - 30,
    ctx.measureText(right).width + 22, 24, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.textAlign = 'left';
  ctx.fillText(hint, 21, VIEW.height - 17);
  ctx.textAlign = 'right';
  ctx.fillText(right, VIEW.width - 21, VIEW.height - 17);
}

function drawTouchControls(ctx, input) {
  if (input.stick) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(input.stick.ox, input.stick.oy, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,209,102,0.85)';
    ctx.beginPath();
    ctx.arc(input.stick.ox + input.stick.dx * 40, input.stick.oy + input.stick.dy * 40, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  const labels = { shoot: 'SHOOT', pass: 'PASS', sprint: 'SPRINT' };
  for (const button of input.touchButtons) {
    ctx.fillStyle = input.buttons[button.id] ? 'rgba(255,209,102,0.9)' : 'rgba(8,16,32,0.55)';
    ctx.beginPath();
    ctx.arc(button.x, button.y, button.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = input.buttons[button.id] ? '#16233f' : '#ffffff';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[button.id], button.x, button.y);
  }
}
