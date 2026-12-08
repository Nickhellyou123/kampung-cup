// KAMPUNG CUP — keyboard and mouse input. Keys drive the controlled player;
// a mouse click sets a run-to spot. Shoot, pass, start and mute are edge
// triggers: read once, then cleared.
const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
};

export function createInput() {
  const held = { up: false, down: false, left: false, right: false, sprint: false };
  const edges = { shoot: false, pass: false, enter: false, mute: false };
  let clickTarget = null;

  function onKeyDown(e) {
    const dir = KEYMAP[e.code];
    if (dir) {
      held[dir] = true;
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    if (e.code === 'Space') { edges.shoot = true; e.preventDefault(); }
    else if (e.code === 'KeyX') edges.pass = true;
    else if (e.code === 'Enter') edges.enter = true;
    else if (e.code === 'KeyM') edges.mute = true;
  }

  function onKeyUp(e) {
    const dir = KEYMAP[e.code];
    if (dir) held[dir] = false;
  }

  return {
    attach() {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
    },
    detach() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
    /** The movement vector from held keys, normalised. */
    moveVector() {
      let mx = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      let my = (held.down ? 1 : 0) - (held.up ? 1 : 0);
      const len = Math.hypot(mx, my);
      if (len > 0) { mx /= len; my /= len; }
      return { mx, my, keys: len > 0, sprint: held.sprint };
    },
    /** Edge triggers, cleared on read. */
    takeEdges() {
      const out = { ...edges };
      edges.shoot = false;
      edges.pass = false;
      edges.enter = false;
      edges.mute = false;
      return out;
    },
    setClickTarget(point) { clickTarget = point; },
    takeClickTarget() {
      const t = clickTarget;
      clickTarget = null;
      return t;
    },
    peekClickTarget() { return clickTarget; },
    clearClickTarget() { clickTarget = null; },
  };
}
