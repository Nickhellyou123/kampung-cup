// KAMPUNG CUP — boot and game loop. In screenshot mode (?shot=...&seed=...) it
// stages one deterministic scene, draws it once and marks the page READY for
// the screenshot tool. Otherwise it runs the interactive match: title screen,
// fixed-step simulation, synthesized sounds, and a canvas scaled to the window.
import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import {
  PHASE_FULLTIME,
  PHASE_GOAL,
  PHASE_PLAY,
  PHASE_TITLE,
  aiMoveFor,
  createWorld,
  startMatch,
  stepWorld,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');
const world = createWorld(seed);
const audio = createAudio();
const input = createInput();

let view = { scale: 1, ox: 0, oy: 0, w: 1280, h: 720, dpr: 1 };

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  view = {
    scale,
    ox: (canvas.width - FIELD.width * scale) / 2,
    oy: (canvas.height - FIELD.height * scale) / 2,
    w, h, dpr,
  };
}

function renderFrame(screen) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#17101f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  draw(ctx, world, screen);
}

function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) * (canvas.width / rect.width) - view.ox) / view.scale;
  const y = ((clientY - rect.top) * (canvas.height / rect.height) - view.oy) / view.scale;
  return { x, y };
}

if (shotName) {
  // ---- Screenshot mode: one deterministic frame, then stop. ----
  resize();
  const screen = stageShot(shotName, world);
  renderFrame(screen);
  renderFrame(screen);
  document.title = 'KAMPUNG CUP — READY';
  if (statusEl) statusEl.textContent = `KAMPUNG CUP screenshot: ${shotName}.`;
} else {
  // ---- Interactive mode. ----
  input.attach();
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pointerdown', (e) => {
    audio.unlock();
    const p = toLogical(e.clientX, e.clientY);
    if (screen === PHASE_TITLE || world.phase === PHASE_FULLTIME) {
      beginMatch();
    } else {
      input.setClickTarget(p);
    }
  });

  let screen = PHASE_TITLE;
  let runTarget = null;
  let last = performance.now();
  let acc = 0;

  function beginMatch() {
    startMatch(world);
    screen = PHASE_PLAY;
    runTarget = null;
    input.clearClickTarget();
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const edges = input.takeEdges();
    if (edges.mute) audio.toggleMute();
    if (edges.enter) {
      audio.unlock();
      if (screen === PHASE_TITLE || world.phase === PHASE_FULLTIME) beginMatch();
    }
    const click = input.takeClickTarget();
    if (click) runTarget = click;

    if (screen === PHASE_PLAY) {
      acc += dt;
      while (acc >= STEP) {
        const keys = input.moveVector();
        let move;
        if (keys.keys) {
          move = { mx: keys.mx, my: keys.my, sprint: keys.sprint, shoot: edges.shoot, pass: edges.pass };
          runTarget = null;
        } else if (runTarget) {
          const controlled = world.players[world.controlledId];
          const dx = runTarget.x - controlled.x;
          const dy = runTarget.y - controlled.y;
          const len = Math.hypot(dx, dy);
          if (len < 14) runTarget = null;
          move = len > 0
            ? { mx: dx / len, my: dy / len, sprint: false, shoot: edges.shoot, pass: edges.pass }
            : { mx: 0, my: 0, sprint: false, shoot: edges.shoot, pass: edges.pass };
        } else {
          move = { mx: 0, my: 0, sprint: false, shoot: edges.shoot, pass: edges.pass };
        }
        edges.shoot = false;
        edges.pass = false;
        stepWorld(world, STEP, move);
        acc -= STEP;
        if (world.events.length > 0) {
          audio.consume(world.events);
          world.events.length = 0;
        }
        if (world.phase === PHASE_FULLTIME) screen = PHASE_FULLTIME;
      }
    }
    if (world.phase === PHASE_GOAL) screen = PHASE_PLAY;
    renderFrame(screen);
    if (statusEl && screen === PHASE_PLAY) {
      statusEl.textContent = `KAMPUNG CUP: Merah ${world.score.red}, Biru ${world.score.blue}.`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
