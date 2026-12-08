// KAMPUNG CUP — the match simulation: 3v3 street soccer on a dirt pitch.
// Fixed-step, deterministic for a given seed. One player is controlled by the
// human; the other five are driven by the same AI the screenshot autopilot uses.
import { BALL, GOAL, MATCH_SECONDS, NAMES, PITCH, PLAYER, TACKLE, TEAMS, WIN_GOALS } from './config.js';
import { int, makeRng, pick, range } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_FULLTIME = 'fulltime';

const GOAL_CELEBRATE = 2.2;
const KEEPER_HOLD = 0.6;

/** The match minute shown in the log: a 120-second match stands in for 90 minutes. */
export function minuteLabel(world) {
  return 1 + Math.floor((world.elapsed / MATCH_SECONDS) * 90);
}

function makePlayer(world, team, role, name, num, x, y) {
  return {
    team, role, name, num,
    x, y, vx: 0, vy: 0,
    face: { x: team === 'red' ? 1 : -1, y: 0 },
    stamina: PLAYER.staminaMax,
    home: { x, y },
    shootCooldown: 0,
    holdT: 0,
    diveErr: null,
  };
}

function kickoffPositions() {
  return {
    red: [
      { role: 'keeper', name: NAMES.red[2], num: 1, x: PITCH.x + 40, y: 360 },
      { role: 'field', name: NAMES.red[0], num: 10, x: 560, y: 360 },
      { role: 'field', name: NAMES.red[1], num: 7, x: 470, y: 230 },
    ],
    blue: [
      { role: 'keeper', name: NAMES.blue[2], num: 1, x: PITCH.x + PITCH.w - 40, y: 360 },
      { role: 'field', name: NAMES.blue[0], num: 9, x: 720, y: 360 },
      { role: 'field', name: NAMES.blue[1], num: 8, x: 810, y: 500 },
    ],
  };
}

/** Seeded pitch decoration: dirt patches, puddles, grass tufts, spectators. */
function makeDecor(seed) {
  const rng = makeRng(seed ^ 0x9e3779b9);
  const patches = [];
  for (let i = 0; i < 26; i += 1) {
    patches.push({
      x: range(rng, PITCH.x, PITCH.x + PITCH.w),
      y: range(rng, PITCH.y, PITCH.y + PITCH.h),
      rx: range(rng, 30, 120),
      ry: range(rng, 14, 42),
      shade: pick(rng, ['#7d4f2c', '#96683c', '#6b4225']),
    });
  }
  const puddles = [];
  for (let i = 0; i < 4; i += 1) {
    puddles.push({
      x: range(rng, PITCH.x + 120, PITCH.x + PITCH.w - 120),
      y: range(rng, PITCH.y + 80, PITCH.y + PITCH.h - 80),
      rx: range(rng, 34, 70),
      ry: range(rng, 10, 18),
    });
  }
  const tufts = [];
  for (let i = 0; i < 46; i += 1) {
    const top = rng() < 0.5;
    tufts.push({
      x: range(rng, PITCH.x - 6, PITCH.x + PITCH.w + 6),
      y: top ? PITCH.y - range(rng, 2, 14) : PITCH.y + PITCH.h + range(rng, 2, 14),
      len: range(rng, 6, 14),
    });
  }
  const crowd = [];
  const shirts = ['#7a3a3f', '#33497a', '#8a6d2f', '#2f5d3a', '#6e6258', '#7a4a30'];
  for (let side = 0; side < 2; side += 1) {
    for (let i = 0; i < 34; i += 1) {
      crowd.push({
        x: 40 + i * 36 + range(rng, -8, 8),
        y: side === 0 ? range(rng, 34, 72) : range(rng, 648, 688),
        r: range(rng, 7, 10),
        shirt: pick(rng, shirts),
        arm: rng() < 0.25,
      });
    }
  }
  return { patches, puddles, tufts, crowd };
}

export function createWorld(seed = 1) {
  const world = {
    seed,
    simRng: makeRng(seed),
    players: [],
    ball: { x: 640, y: 360, vx: 0, vy: 0, owner: null, noCaptureUntil: 0 },
    score: { red: 0, blue: 0 },
    elapsed: 0,
    phase: PHASE_TITLE,
    phaseT: 0,
    log: [],
    events: [],
    dust: [],
    goalScorer: null,
    winner: null,
    decor: makeDecor(seed),
    controlledId: 1, // Budi, red #10
    time: 0,
  };
  resetKickoff(world);
  return world;
}

/** Kickoff: the team named restarts with the ball at its striker's feet. */
export function resetKickoff(world, kickoffTeam = 'red') {
  const spots = kickoffPositions();
  world.players = [];
  for (const team of ['red', 'blue']) {
    for (const spot of spots[team]) {
      world.players.push(makePlayer(world, team, spot.role, spot.name, spot.num, spot.x, spot.y));
    }
  }
  const striker = world.players.find((p) => p.team === kickoffTeam && p.num === (kickoffTeam === 'red' ? 10 : 9));
  striker.x = 610 + (kickoffTeam === 'red' ? 0 : 60);
  striker.y = 360;
  striker.face = { x: TEAMS[kickoffTeam].attacks, y: 0 };
  world.ball = {
    x: striker.x + TEAMS[kickoffTeam].attacks * BALL.dribbleOffset,
    y: 360, vx: 0, vy: 0,
    owner: striker, noCaptureUntil: 0, lastTouch: striker,
  };
  world.dust = [];
  for (const p of world.players) p.pressureT = 0;
}

function logEvent(world, text) {
  world.log.push({ min: minuteLabel(world), text });
  if (world.log.length > 6) world.log.shift();
}

function goalX(team) {
  // The x of the goal the team attacks.
  return TEAMS[team].attacks === 1 ? PITCH.x + PITCH.w : PITCH.x;
}

function ownGoalX(team) {
  return TEAMS[team].attacks === 1 ? PITCH.x : PITCH.x + PITCH.w;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function burstDust(world, x, y, n, spread = 60) {
  for (let i = 0; i < n; i += 1) {
    if (world.dust.length > 140) return;
    const a = world.simRng() * Math.PI * 2;
    const sp = range(world.simRng, 20, spread);
    world.dust.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 14,
      life: range(world.simRng, 0.4, 0.9), maxLife: 0.9,
      size: range(world.simRng, 3, 7),
    });
  }
}

function kickBall(world, player, tx, ty, power) {
  const dx = tx - world.ball.x;
  const dy = ty - world.ball.y;
  const len = Math.hypot(dx, dy) || 1;
  world.ball.vx = (dx / len) * power;
  world.ball.vy = (dy / len) * power;
  world.ball.owner = null;
  world.ball.noCaptureUntil = world.time + BALL.captureCooldown;
  world.ball.lastTouch = player;
  player.face = { x: dx / len, y: dy / len };
  world.events.push({ type: 'kick' });
  burstDust(world, world.ball.x, world.ball.y, 8, 90);
}

function shootAtGoal(world, player) {
  const gx = goalX(player.team);
  const gy = 360 + range(world.simRng, -46, 46);
  kickBall(world, player, gx, gy, BALL.kickPower);
}

function passToMate(world, player) {
  const mates = world.players.filter((p) => p.team === player.team && p !== player && p.role === 'field');
  if (mates.length === 0) return false;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const dx = mate.x - player.x;
    const dy = mate.y - player.y;
    const forward = dx * player.face.x + dy * player.face.y;
    const d = Math.hypot(dx, dy) || 1;
    const score = forward / d - d / 900;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  if (!best) return false;
  // Lead the pass slightly ahead of the receiver.
  kickBall(world, player, best.x + best.vx * 0.25, best.y + best.vy * 0.25, BALL.passPower);
  return true;
}

/** The AI decision for a field player: {mx, my, sprint, shoot, pass}. */
export function aiMoveFor(world, player) {
  const ball = world.ball;
  const out = { mx: 0, my: 0, sprint: false, shoot: false, pass: false };
  const gx = goalX(player.team);
  const goalDist = dist(player.x, player.y, gx, 360);
  player.shootCooldown = Math.max(0, player.shootCooldown - 1 / 60);

  if (ball.owner === player) {
    // Dribble at the goal; shoot when close, pass when crowded.
    const dx = gx - player.x;
    const dy = 360 - player.y;
    const len = Math.hypot(dx, dy) || 1;
    out.mx = dx / len;
    out.my = dy / len;
    out.sprint = goalDist > 240;
    if (goalDist < 200 && player.shootCooldown <= 0) {
      out.shoot = true;
      player.shootCooldown = 3;
    } else if (goalDist < 420) {
      const near = world.players.filter((p) => p.team !== player.team && dist(p.x, p.y, player.x, player.y) < 70);
      if (near.length >= 2 && world.simRng() < 0.1) out.pass = true;
    }
    return out;
  }

  if (ball.owner && ball.owner.team === player.team) {
    // Support run: get open, ahead and wide of the carrier.
    const carrier = ball.owner;
    const dir = TEAMS[player.team].attacks;
    const wide = player.num % 2 === 0 ? 130 : -130;
    const tx = Math.min(PITCH.x + PITCH.w - 60, Math.max(PITCH.x + 60, carrier.x + dir * 170));
    const ty = Math.min(PITCH.y + PITCH.h - 50, Math.max(PITCH.y + 50, carrier.y + wide));
    const dx = tx - player.x;
    const dy = ty - player.y;
    const len = Math.hypot(dx, dy);
    if (len > 14) { out.mx = dx / len; out.my = dy / len; }
    return out;
  }

  // No one has it, or the other team has it: nearest field player chases.
  const mates = world.players.filter((p) => p.team === player.team && p.role === 'field');
  const chaser = mates.reduce((a, b) => (dist(a.x, a.y, ball.x, ball.y) < dist(b.x, b.y, ball.x, ball.y) ? a : b));
  if (chaser === player) {
    const ix = ball.x + ball.vx * 0.22;
    const iy = ball.y + ball.vy * 0.22;
    const dx = ix - player.x;
    const dy = iy - player.y;
    const len = Math.hypot(dx, dy) || 1;
    out.mx = dx / len;
    out.my = dy / len;
    out.sprint = len > 160;
    return out;
  }
  // The other field player holds a shifted home spot.
  const tx = player.home.x + (ball.x - 640) * 0.18;
  const ty = player.home.y + (ball.y - 360) * 0.25;
  const dx = tx - player.x;
  const dy = ty - player.y;
  const len = Math.hypot(dx, dy);
  if (len > 16) { out.mx = dx / len; out.my = dy / len; }
  return out;
}

function keeperMoveFor(world, player) {
  const ball = world.ball;
  if (ball.owner === player) {
    // Hold it a moment, then clear it upfield.
    player.holdT += 1 / 60;
    if (player.holdT > KEEPER_HOLD) {
      player.holdT = 0;
      passToMate(world, player);
    }
    return { mx: 0, my: 0, sprint: false, shoot: false, pass: false };
  }
  const gx = ownGoalX(player.team);
  const lineX = player.team === 'red' ? gx + 34 : gx - 34;
  let tx = lineX;
  let ty = Math.min(GOAL.mouthBottom - 24, Math.max(GOAL.mouthTop + 24, ball.y));
  let sprint = false;
  let diving = false;
  if (!ball.owner && ball.vx !== 0) {
    // A shot flying at this goal: dive at where it crosses the line — but a
    // keeper reads a shot imperfectly, so the dive point has a fixed error
    // for this shot (drawn once, not re-rolled every step).
    const towardGoal = player.team === 'red' ? ball.vx < 0 : ball.vx > 0;
    const t = (gx - ball.x) / ball.vx;
    if (towardGoal && t > 0 && t < 1.2) {
      const yAtGoal = ball.y + ball.vy * t;
      if (yAtGoal > GOAL.mouthTop - 20 && yAtGoal < GOAL.mouthBottom + 20) {
        if (player.diveErr == null) player.diveErr = range(world.simRng, -38, 38);
        tx = lineX;
        ty = Math.min(GOAL.mouthBottom - 10, Math.max(GOAL.mouthTop + 10, yAtGoal + player.diveErr));
        sprint = true;
        diving = true;
      }
    }
  }
  if (!diving) {
    player.diveErr = null;
    if (ball.owner && dist(ball.x, ball.y, gx, 360) < 210 && Math.abs(ball.vx) > 120) {
      // An opponent dribbling at the goal: rush him.
      tx = ball.x;
      ty = ball.y;
      sprint = true;
    }
  }
  const dx = tx - player.x;
  const dy = ty - player.y;
  const len = Math.hypot(dx, dy);
  if (len < 6) return { mx: 0, my: 0, sprint: false, shoot: false, pass: false };
  return { mx: dx / len, my: dy / len, sprint, shoot: false, pass: false };
}

function movePlayer(world, player, move, dt) {
  const sprinting = move.sprint && player.stamina > PLAYER.minStaminaToSprint;
  let speed = PLAYER.speed * (sprinting ? PLAYER.sprintMul : 1);
  if (player.role === 'keeper' && sprinting) speed *= PLAYER.keeperLungeMul;
  if (world.ball.owner === player) speed *= PLAYER.dribbleMul;
  if (sprinting) player.stamina = Math.max(0, player.stamina - PLAYER.staminaDrain * dt);
  else player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRegen * dt);
  const len = Math.hypot(move.mx, move.my);
  if (len > 0.01) {
    player.vx = (move.mx / len) * speed;
    player.vy = (move.my / len) * speed;
    player.face = { x: move.mx / len, y: move.my / len };
  } else {
    player.vx = 0;
    player.vy = 0;
  }
  player.x = Math.min(PITCH.x + PITCH.w - 8, Math.max(PITCH.x + 8, player.x + player.vx * dt));
  player.y = Math.min(PITCH.y + PITCH.h - 8, Math.max(PITCH.y + 8, player.y + player.vy * dt));
  // Dust kicked up by fast feet.
  const pace = Math.hypot(player.vx, player.vy);
  if (pace > 170 && world.simRng() < 0.35) {
    burstDust(world, player.x - player.face.x * 12, player.y + 12, 1, 30);
  }
}

function separatePlayers(world) {
  const ps = world.players;
  for (let i = 0; i < ps.length; i += 1) {
    for (let j = i + 1; j < ps.length; j += 1) {
      const a = ps[i];
      const b = ps[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER.radius * 2 - 4;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

function stepBall(world, dt) {
  const ball = world.ball;
  if (ball.owner) {
    const o = ball.owner;
    // The ball stays at the carrier's feet — and never across the goal line.
    ball.x = Math.min(
      PITCH.x + PITCH.w - BALL.radius,
      Math.max(PITCH.x + BALL.radius, o.x + o.face.x * BALL.dribbleOffset),
    );
    ball.y = Math.min(
      PITCH.y + PITCH.h - BALL.radius,
      Math.max(PITCH.y + BALL.radius, o.y + o.face.y * BALL.dribbleOffset),
    );
    ball.vx = o.vx;
    ball.vy = o.vy;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.exp(-BALL.friction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 720) {
    ball.vx = (ball.vx / speed) * 720;
    ball.vy = (ball.vy / speed) * 720;
  }

  // Goals: the mouths are open; anywhere else the street walls keep it in.
  if (ball.x - BALL.radius <= PITCH.x) {
    if (ball.y > GOAL.mouthTop && ball.y < GOAL.mouthBottom) return 'goal-blue';
    ball.x = PITCH.x + BALL.radius;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x + BALL.radius >= PITCH.x + PITCH.w) {
    if (ball.y > GOAL.mouthTop && ball.y < GOAL.mouthBottom) return 'goal-red';
    ball.x = PITCH.x + PITCH.w - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  if (ball.y - BALL.radius <= PITCH.y) {
    ball.y = PITCH.y + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y + BALL.radius >= PITCH.y + PITCH.h) {
    ball.y = PITCH.y + PITCH.h - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }

  // Capture: the first player to reach a loose ball traps it. A keeper gets a
  // slightly wider reach on a slow ball — but a fast shot is hard to hold,
  // so his reach shrinks against one.
  if (world.time > ball.noCaptureUntil) {
    for (const p of world.players) {
      const reach = p.role === 'keeper'
        ? (speed > 380 ? 16 : BALL.keeperCaptureRange)
        : BALL.captureRange;
      if (dist(p.x, p.y, ball.x, ball.y) < reach) {
        // A keeper smothering a fast ball at his own goal is a save.
        if (p.role === 'keeper' && speed > 380 && dist(p.x, p.y, ownGoalX(p.team), 360) < 260) {
          world.events.push({ type: 'save' });
          logEvent(world, `Save by ${p.name}!`);
        }
        ball.owner = p;
        ball.vx = 0;
        ball.vy = 0;
        if (p.role === 'keeper') p.holdT = 0;
        break;
      }
    }
  }
  return null;
}

function onGoal(world, team) {
  world.score[team] += 1;
  world.lastScorer = team;
  world.goalScorer = world.ball.lastTouch;
  const scorer = world.goalScorer ? world.goalScorer.name : TEAMS[team].name;
  logEvent(world, `GOAL — ${scorer} scores! ${world.score.red}-${world.score.blue}`);
  world.events.push({ type: 'goal' });
  world.phase = PHASE_GOAL;
  world.phaseT = 0;
  world.ball.vx = 0;
  world.ball.vy = 0;
}

function endMatch(world) {
  world.phase = PHASE_FULLTIME;
  world.phaseT = 0;
  const { red, blue } = world.score;
  world.winner = red === blue ? 'draw' : red > blue ? 'red' : 'blue';
  if (world.winner === 'draw') logEvent(world, `FULL TIME — honours even at ${red}-${blue}`);
  else logEvent(world, `FULL TIME — ${TEAMS[world.winner].name} win the KAMPUNG CUP!`);
  world.events.push({ type: 'whistle' });
}

/**
 * Advance the simulation one fixed step. `input` drives the controlled player:
 * {mx, my, sprint, shoot, pass} — shoot/pass are edge triggers, read once.
 * In autopilot mode the caller passes aiMoveFor(world, controlled) instead.
 */
export function stepWorld(world, dt, input) {
  world.time += dt;
  if (world.phase === PHASE_TITLE) return;
  if (world.phase === PHASE_FULLTIME) {
    world.phaseT += dt;
    return;
  }
  if (world.phase === PHASE_GOAL) {
    world.phaseT += dt;
    // Dust settles while the crowd cheers.
    for (const d of world.dust) { d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt; }
    world.dust = world.dust.filter((d) => d.life > 0);
    if (world.phaseT >= GOAL_CELEBRATE) {
      if (world.score.red >= WIN_GOALS || world.score.blue >= WIN_GOALS) endMatch(world);
      else {
        // The team that conceded restarts with the ball.
        resetKickoff(world, world.lastScorer === 'red' ? 'blue' : 'red');
        world.phase = PHASE_PLAY;
        world.phaseT = 0;
      }
    }
    return;
  }

  // PHASE_PLAY
  world.elapsed += dt;
  const controlled = world.players[world.controlledId];
  for (const p of world.players) {
    let move;
    if (p === controlled) move = input;
    else if (p.role === 'keeper') move = keeperMoveFor(world, p);
    else move = aiMoveFor(world, p);
    if (move.shoot && world.ball.owner === p) shootAtGoal(world, p);
    else if (move.pass && world.ball.owner === p) passToMate(world, p);
    movePlayer(world, p, move, dt);
  }
  separatePlayers(world);
  // Tackle: a defender glued to the carrier for a moment wins the ball back.
  const carrier = world.ball.owner;
  if (carrier) {
    const foes = world.players.filter(
      (p) => p.team !== carrier.team && dist(p.x, p.y, carrier.x, carrier.y) < TACKLE.range,
    );
    if (foes.length > 0) {
      carrier.pressureT = (carrier.pressureT || 0) + dt;
      if (carrier.pressureT >= TACKLE.time) {
        const thief = foes.reduce((a, b) =>
          dist(a.x, a.y, carrier.x, carrier.y) < dist(b.x, b.y, carrier.x, carrier.y) ? a : b,
        );
        world.ball.owner = thief;
        world.ball.lastTouch = thief;
        carrier.pressureT = 0;
        logEvent(world, `Tackle by ${thief.name}!`);
        world.events.push({ type: 'kick' });
      }
    } else {
      carrier.pressureT = 0;
    }
  }
  const goal = stepBall(world, dt);
  if (goal === 'goal-red') onGoal(world, 'red');
  else if (goal === 'goal-blue') onGoal(world, 'blue');

  for (const d of world.dust) { d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt; }
  world.dust = world.dust.filter((d) => d.life > 0);

  if (world.phase === PHASE_PLAY && world.elapsed >= MATCH_SECONDS) endMatch(world);
}

/** Start a fresh match from the title screen. */
export function startMatch(world) {
  world.score = { red: 0, blue: 0 };
  world.elapsed = 0;
  world.log = [];
  world.winner = null;
  world.goalScorer = null;
  resetKickoff(world);
  world.phase = PHASE_PLAY;
  world.phaseT = 0;
  logEvent(world, 'KICK OFF — Kampung Nusa vs Kampung Sari');
  world.events.push({ type: 'whistle' });
}

export function clockString(world) {
  const left = Math.max(0, MATCH_SECONDS - world.elapsed);
  const m = Math.floor(left / 60);
  const s = Math.floor(left % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function scoreString(world) {
  return `${world.score.red} - ${world.score.blue}`;
}
