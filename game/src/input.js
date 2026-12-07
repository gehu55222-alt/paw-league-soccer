// Keyboard, mouse and touch in one place. The match reads a plain intent
// object each frame: a move vector, held buttons, and one-frame presses.
// Mouse position aims passes and shots; on touch screens a left-half
// virtual stick moves and three right-side buttons act.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const input = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    passHeld: false,
    shootHeld: false,
    throughHeld: false,
    mouseX: 640,
    mouseY: 360,
    mouseSeen: false,
    stick: null,
    buttons: { pass: false, shoot: false, sprint: false },
    consumePress(code) {
      if (pressed.has(code)) {
        pressed.delete(code);
        return true;
      }
      return false;
    },
    anyPress() {
      return pressed.size > 0;
    },
    clearPresses() {
      pressed.clear();
    },
    update() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      if (input.stick) {
        x += input.stick.dx;
        y += input.stick.dy;
      }
      const len = Math.hypot(x, y);
      if (len > 1) {
        x /= len;
        y /= len;
      }
      input.moveX = x;
      input.moveY = y;
      input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || input.buttons.sprint;
      input.passHeld = keys.has('KeyJ') || keys.has('KeyZ') || input.buttons.pass;
      input.shootHeld = keys.has('KeyK') || keys.has('KeyX') || input.buttons.shoot;
      input.throughHeld = keys.has('KeyL') || keys.has('KeyC');
    },
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const point = toGame(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.mouseSeen = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = toGame(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.mouseSeen = true;
    pressed.add(event.button === 2 ? 'MouseRight' : 'MouseLeft');
    if (event.button === 0) input.buttons.pass = true;
    if (event.button === 2) input.buttons.shoot = true;
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) input.buttons.pass = false;
    if (event.button === 2) input.buttons.shoot = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  // Touch: left half is a floating stick, right side holds three buttons
  // whose centres the HUD draws; hit tests mirror those centres.
  const touchButtons = [
    { id: 'shoot', x: 1172, y: 560, r: 52 },
    { id: 'pass', x: 1062, y: 622, r: 46 },
    { id: 'sprint', x: 1178, y: 668, r: 40 },
  ];
  input.touchButtons = touchButtons;
  input.touchActive = false;
  const liveTouches = new Map();

  function refreshTouch() {
    input.buttons.pass = false;
    input.buttons.shoot = false;
    input.buttons.sprint = false;
    input.stick = null;
    for (const touch of liveTouches.values()) {
      if (touch.kind === 'stick') {
        const dx = (touch.x - touch.ox) / 56;
        const dy = (touch.y - touch.oy) / 56;
        const len = Math.hypot(dx, dy);
        const scale = len > 1 ? 1 / len : 1;
        input.stick = { ox: touch.ox, oy: touch.oy, dx: dx * scale, dy: dy * scale };
      } else {
        input.buttons[touch.kind] = true;
      }
    }
  }

  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    input.touchActive = true;
    for (const touch of event.changedTouches) {
      const point = toGame(touch);
      const button = touchButtons.find(
        (b) => Math.hypot(point.x - b.x, point.y - b.y) < b.r + 14,
      );
      if (button) {
        liveTouches.set(touch.identifier, { kind: button.id, x: point.x, y: point.y });
        pressed.add('Touch' + button.id);
      } else if (point.x < canvas.width * 0.55) {
        liveTouches.set(touch.identifier, {
          kind: 'stick', ox: point.x, oy: point.y, x: point.x, y: point.y,
        });
      } else {
        pressed.add('TouchTap');
        input.mouseX = point.x;
        input.mouseY = point.y;
      }
    }
    refreshTouch();
  }, { passive: false });

  canvas.addEventListener('touchmove', (event) => {
    event.preventDefault();
    for (const touch of event.changedTouches) {
      const live = liveTouches.get(touch.identifier);
      if (!live) continue;
      const point = toGame(touch);
      live.x = point.x;
      live.y = point.y;
    }
    refreshTouch();
  }, { passive: false });

  function endTouch(event) {
    for (const touch of event.changedTouches) liveTouches.delete(touch.identifier);
    refreshTouch();
  }
  canvas.addEventListener('touchend', endTouch);
  canvas.addEventListener('touchcancel', endTouch);

  return input;
}
