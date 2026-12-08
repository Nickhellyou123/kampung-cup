// KAMPUNG CUP — everything the eye sees: a dusk sky, floodlights, a dirt pitch
// with chalk lines and puddles, the crowd at the edges, the players, the ball,
// dust, and the HUD (score, clock, match log, stamina). Canvas 2D, drawn over
// the fixed 1280x720 logical field.
import { BALL, FIELD, FONT, GOAL, MATCH_SECONDS, PALETTE, PITCH, PLAYER, TEAMS } from './config.js';
import { PHASE_FULLTIME, PHASE_GOAL, PHASE_TITLE, clockString, minuteLabel, scoreString } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.45, PALETTE.skyMid);
  g.addColorStop(0.75, PALETTE.skyLow);
  g.addColorStop(1, '#3a1f33');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Low sun, half-sunk behind the rooftops.
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(1050, 118, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 160, 0.25)';
  ctx.beginPath();
  ctx.arc(1050, 118, 58, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrowd(ctx, world) {
  for (const c of world.decor.crowd) {
    ctx.fillStyle = PALETTE.crowd;
    ctx.beginPath();
    ctx.arc(c.x, c.y + 8, c.r + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.shirt;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
    if (c.arm) {
      ctx.strokeStyle = c.shirt;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y - 4);
      ctx.lineTo(c.x + 8, c.y - 20);
      ctx.stroke();
    }
  }
}

function drawFloodlights(ctx) {
  const poles = [
    { x: 150, y: 84 }, { x: 640, y: 66 }, { x: 1130, y: 84 },
    { x: 150, y: 636 }, { x: 640, y: 654 }, { x: 1130, y: 636 },
  ];
  for (const p of poles) {
    ctx.strokeStyle = '#241a2e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y + (p.y < 360 ? 18 : -18));
    ctx.stroke();
    const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 46);
    glow.addColorStop(0, 'rgba(255, 233, 176, 0.95)');
    glow.addColorStop(1, 'rgba(255, 233, 176, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.floodlight;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Soft light wash over the pitch.
  const wash = ctx.createRadialGradient(640, 360, 60, 640, 360, 620);
  wash.addColorStop(0, 'rgba(255, 233, 176, 0.10)');
  wash.addColorStop(1, 'rgba(255, 233, 176, 0)');
  ctx.fillStyle = wash;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
}

function drawPitch(ctx, world) {
  ctx.fillStyle = PALETTE.dirt;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  for (const p of world.decor.patches) {
    ctx.fillStyle = p.shade;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const p of world.decor.puddles) {
    ctx.fillStyle = PALETTE.puddle;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 233, 176, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx * 0.7, p.ry * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Grass tufts at the edges.
  ctx.strokeStyle = '#5d7a3a';
  ctx.lineWidth = 2;
  for (const t of world.decor.tufts) {
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x + 3, t.y - t.len);
    ctx.moveTo(t.x + 4, t.y);
    ctx.lineTo(t.x + 6, t.y - t.len * 0.8);
    ctx.stroke();
  }
  // Chalk lines.
  ctx.strokeStyle = PALETTE.chalk;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.85;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(640, PITCH.y);
  ctx.lineTo(640, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 360, 80, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.chalk;
  ctx.beginPath();
  ctx.arc(640, 360, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes.
  ctx.strokeRect(PITCH.x, 230, 130, 260);
  ctx.strokeRect(PITCH.x + PITCH.w - 130, 230, 130, 260);
  ctx.globalAlpha = 1;
}

function drawGoals(ctx) {
  for (const side of [-1, 1]) {
    const gx = side === -1 ? PITCH.x : PITCH.x + PITCH.w;
    const nx = side === -1 ? gx - GOAL.depth : gx;
    ctx.fillStyle = 'rgba(20, 12, 28, 0.55)';
    ctx.fillRect(nx, GOAL.mouthTop, GOAL.depth, GOAL.mouthBottom - GOAL.mouthTop);
    ctx.strokeStyle = 'rgba(243, 234, 216, 0.5)';
    ctx.lineWidth = 1;
    for (let y = GOAL.mouthTop + 16; y < GOAL.mouthBottom; y += 16) {
      ctx.beginPath();
      ctx.moveTo(nx, y);
      ctx.lineTo(nx + GOAL.depth, y);
      ctx.stroke();
    }
    for (let x = nx + 8; x < nx + GOAL.depth; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, GOAL.mouthTop);
      ctx.lineTo(x, GOAL.mouthBottom);
      ctx.stroke();
    }
    ctx.strokeStyle = PALETTE.chalk;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, GOAL.mouthTop);
    ctx.lineTo(gx, GOAL.mouthBottom);
    ctx.stroke();
    ctx.fillStyle = PALETTE.chalk;
    ctx.beginPath();
    ctx.arc(gx, GOAL.mouthTop, 5, 0, Math.PI * 2);
    ctx.arc(gx, GOAL.mouthBottom, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDust(ctx, world) {
  for (const d of world.dust) {
    const a = Math.max(0, d.life / d.maxLife) * 0.45;
    ctx.fillStyle = `rgba(214, 178, 132, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(b.x + 2, b.y + 5, BALL.radius, BALL.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fdfbf6';
  ctx.beginPath();
  ctx.arc(b.x, b.y, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(b.x - 2, b.y - 2, 2.4, 0, Math.PI * 2);
  ctx.arc(b.x + 3, b.y + 2, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayers(ctx, world) {
  for (const p of world.players) {
    const team = TEAMS[p.team];
    const jersey = p.role === 'keeper' ? team.keeper : team.color;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + 12, PLAYER.radius, PLAYER.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled player gets a white ring so the eye finds him.
    if (p === world.players[world.controlledId]) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - PLAYER.radius - 16);
      ctx.lineTo(p.x - 6, p.y - PLAYER.radius - 26);
      ctx.lineTo(p.x + 6, p.y - PLAYER.radius - 26);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = jersey;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.dark;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius - 1, 0, Math.PI * 2);
    ctx.stroke();
    // Facing tick.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.face.x * (PLAYER.radius - 3), p.y + p.face.y * (PLAYER.radius - 3));
    ctx.stroke();
    // Shirt number.
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
    // Name above.
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = 'rgba(255, 246, 232, 0.9)';
    ctx.fillText(p.name, p.x, p.y - PLAYER.radius - 8);
  }
}

function drawHud(ctx, world) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 300, 10, 680, 56, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 300, 10, 680, 56, 10);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText('KAMPUNG CUP', 640, 24);
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${TEAMS.red.name} ${scoreString(world)} ${TEAMS.blue.name}`, 640, 48);

  ctx.textAlign = 'left';
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = TEAMS.red.light;
  ctx.fillText('MERAH · Nusa', 318, 26);
  ctx.fillStyle = TEAMS.blue.light;
  ctx.fillText('BIRU · Sari', 318, 48);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(clockString(world), 962, 32);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${minuteLabel(world)}' · 120s match`, 962, 52);

  // Match log, right edge.
  const log = world.log.slice(-5);
  const lh = 24;
  const panelH = 30 + log.length * lh;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 1010, 78, 252, panelH, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('MATCH LOG', 1024, 96);
  ctx.font = `12px ${FONT}`;
  log.forEach((entry, i) => {
    ctx.fillStyle = i === log.length - 1 ? PALETTE.text : PALETTE.muted;
    ctx.fillText(`${entry.min}' — ${entry.text}`, 1024, 96 + (i + 1) * lh, 228);
  });

  // Stamina bar for the controlled player, bottom left.
  const p = world.players[world.controlledId];
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 16, 668, 220, 38, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${p.name.toUpperCase()} · STAMINA`, 28, 680);
  ctx.fillStyle = '#3a2a20';
  roundRect(ctx, 28, 688, 196, 9, 4);
  ctx.fill();
  const frac = p.stamina / PLAYER.staminaMax;
  ctx.fillStyle = frac > 0.4 ? '#7dc383' : '#e5a83b';
  if (frac > 0.01) {
    roundRect(ctx, 28, 688, 196 * frac, 9, 4);
    ctx.fill();
  }

  // Controls hint, bottom centre, on a dark strip so the crowd stays behind it.
  ctx.fillStyle = 'rgba(20, 12, 28, 0.72)';
  roundRect(ctx, 380, 676, 520, 24, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 246, 232, 0.85)';
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('WASD / arrows move · SPACE shoot · X pass · SHIFT sprint · M mute', 640, 692);
}

function drawGoalBanner(ctx, world) {
  const t = Math.min(1, world.phaseT / 0.35);
  const scale = 0.7 + 0.3 * t;
  ctx.save();
  ctx.translate(640, 330);
  ctx.scale(scale, scale);
  ctx.globalAlpha = Math.min(1, world.phaseT * 3);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillStyle = PALETTE.banner;
  ctx.strokeStyle = 'rgba(20, 12, 28, 0.9)';
  ctx.lineWidth = 10;
  ctx.strokeText('GOAL!', 0, 0);
  ctx.fillText('GOAL!', 0, 0);
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  const scorer = world.goalScorer ? world.goalScorer.name : '';
  ctx.fillText(`${scorer} makes it ${scoreString(world)}`, 0, 62);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(23, 16, 31, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.banner;
  ctx.font = `bold 92px ${FONT}`;
  ctx.fillText('KAMPUNG CUP', 640, 240);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `28px ${FONT}`;
  ctx.fillText('Street Soccer at Dusk', 640, 306);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Kampung Nusa  vs  Kampung Sari  ·  3v3  ·  120 seconds  ·  First to 3', 640, 352);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `18px ${FONT}`;
  ctx.fillText('WASD / arrows — move      SPACE — shoot      X — pass      SHIFT — sprint', 640, 420);
  ctx.fillText('Click a spot on the pitch to run there', 640, 452);
  const blink = Math.floor(world.time * 1.6) % 2 === 0;
  if (blink) {
    ctx.fillStyle = PALETTE.banner;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('Press Enter or click to start', 640, 520);
  }
}

function drawFulltime(ctx, world) {
  ctx.fillStyle = 'rgba(23, 16, 31, 0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 340, 130, 600, 430, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 340, 130, 600, 430, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('FULL TIME', 640, 168);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText(scoreString(world), 640, 226);
  ctx.font = `bold 22px ${FONT}`;
  if (world.winner === 'draw') {
    ctx.fillText('Honours even — a proper tarkam draw', 640, 282);
  } else {
    ctx.fillStyle = TEAMS[world.winner].light;
    ctx.fillText(`${TEAMS[world.winner].name} win the KAMPUNG CUP!`, 640, 282);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('MATCH LOG', 380, 322);
  ctx.font = `13px ${FONT}`;
  world.log.forEach((entry, i) => {
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`${entry.min}' — ${entry.text}`, 380, 322 + (i + 1) * 24);
  });
  ctx.textAlign = 'center';
  const blink = Math.floor(world.time * 1.6) % 2 === 0;
  if (blink) {
    ctx.fillStyle = PALETTE.banner;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Press Enter to play again', 640, 528);
  }
}

/** Draw one frame. `screen` is 'title', 'play' or 'fulltime'. */
export function draw(ctx, world, screen) {
  drawSky(ctx, world);
  drawCrowd(ctx, world);
  drawPitch(ctx, world);
  drawGoals(ctx);
  drawFloodlights(ctx);
  drawDust(ctx, world);
  drawBall(ctx, world);
  drawPlayers(ctx, world);
  if (screen === PHASE_TITLE) {
    drawTitle(ctx, world);
    return;
  }
  if (screen === PHASE_FULLTIME) {
    drawFulltime(ctx, world);
    return;
  }
  drawHud(ctx, world);
  if (world.phase === PHASE_GOAL) drawGoalBanner(ctx, world);
}
