// Paw League tuning: pitch geometry, the two cat clubs, difficulties and
// the 5-a-side formation both teams line up in. Every other module reads
// its numbers from here so the match, the AI and the renderer agree.

export const VIEW = { width: 1280, height: 720 };

// The pitch in world units. Goals sit on the left and right lines, the
// mouth is centred vertically, and the penalty boxes reach in from each end.
export const PITCH = {
  left: 96,
  right: 1184,
  top: 104,
  bottom: 656,
  goalHalf: 52,
  goalDepth: 38,
  boxDepth: 168,
  boxHalf: 158,
  sixDepth: 62,
  sixHalf: 84,
  spotDist: 118,
  centreR: 86,
};
PITCH.width = PITCH.right - PITCH.left;
PITCH.height = PITCH.bottom - PITCH.top;
PITCH.cx = (PITCH.left + PITCH.right) / 2;
PITCH.cy = (PITCH.top + PITCH.bottom) / 2;

// Lanlan Rovers: golden tabbies in crimson. Nao Nao Athletic: orange-white
// bicolours in royal blue. Kit, fur and trim colours are kept apart so a
// player reads at a glance even when the screenshot is shrunk.
export const TEAMS = [
  {
    id: 'lanlan',
    name: 'Lanlan Rovers',
    short: 'LAN',
    kit: '#c6283c',
    kitDark: '#8e1a2b',
    shorts: '#f7f3e8',
    fur: '#c98d4b',
    furDark: '#8a5a28',
    muzzle: '#f3e2c2',
    accent: '#ffd166',
    names: ['Mochi', 'Biscuit', 'Pudding', 'Tofu', 'Lanlan'],
  },
  {
    id: 'naonao',
    name: 'Nao Nao Athletic',
    short: 'NAO',
    kit: '#2456c8',
    kitDark: '#173a8a',
    shorts: '#16233f',
    fur: '#e08a3c',
    furDark: '#a85a1e',
    muzzle: '#fff6ea',
    accent: '#7fe3ff',
    names: ['Pepper', 'Miso', 'Soda', 'Waffle', 'Nao Nao'],
  },
];

// Home spots as fractions of the pitch for a team defending the left goal
// and attacking right; the other side mirrors x. Goalkeeper, two defenders,
// a playmaker and a striker who leads the line.
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.5, pace: 0.82 },
  { role: 'DF', x: 0.22, y: 0.26, pace: 0.94 },
  { role: 'DF', x: 0.22, y: 0.74, pace: 0.94 },
  { role: 'MF', x: 0.42, y: 0.5, pace: 1.0 },
  { role: 'FW', x: 0.62, y: 0.5, pace: 1.06 },
];

// Difficulty bends the visitors' pace, reactions, pressing and finishing,
// and how kindly their goalkeeper reads a shot.
export const DIFFICULTIES = [
  { id: 'amateur', label: 'Amateur', aiPace: 0.86, react: 0.55, press: 0.55, finish: 0.55, keeper: 0.5 },
  { id: 'pro', label: 'Pro', aiPace: 0.97, react: 0.8, press: 0.85, finish: 0.78, keeper: 0.78 },
  { id: 'legend', label: 'Legend', aiPace: 1.06, react: 1.05, press: 1.15, finish: 0.95, keeper: 1.0 },
];

// Real seconds a full 90-minute match lasts, chosen on the menu.
export const MATCH_LENGTHS = [60, 120, 180];

export const PLAYER_R = 15;
export const BALL_R = 9;
export const BASE_PACE = 238; // world units per second at a jog
export const SPRINT_BONUS = 1.42;
