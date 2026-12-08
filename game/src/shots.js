// KAMPUNG CUP — the deterministic screenshot scenes behind ?shot=kickoff|goal|
// dribble|fulltime. Each one plays the real rules forward from a fresh world
// for a fixed number of steps, steered by the same AI that drives the other
// five players, so the frame is what a short game really looks like — and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import {
  PHASE_FULLTIME,
  PHASE_GOAL,
  PHASE_PLAY,
  aiMoveFor,
  createWorld,
  startMatch,
  stepWorld,
} from './world.js';

const KICKOFF_SECONDS = 4;
const DRIBBLE_SECONDS = 18;
const GOAL_HUNT_SECONDS = 55;
const GOAL_BREAKAWAY_SECONDS = 8;

function autoInput(world) {
  return aiMoveFor(world, world.players[world.controlledId]);
}

function simulate(world, seconds, until) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, STEP, autoInput(world));
    if (until && until(world)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Any unknown name is the kickoff scene.
 */
export function stageShot(name, world) {
  startMatch(world);
  if (name === 'goal') {
    simulate(world, GOAL_HUNT_SECONDS, (w) => w.phase === PHASE_GOAL);
    if (world.phase !== PHASE_GOAL) {
      // No goal in open play: set up a breakaway and let the striker finish it.
      const striker = world.players[world.controlledId];
      striker.x = 950;
      striker.y = 360;
      striker.vx = 0;
      striker.vy = 0;
      world.ball.owner = striker;
      world.ball.x = striker.x + 20;
      world.ball.y = striker.y;
      const keeper = world.players.find((p) => p.team === 'blue' && p.role === 'keeper');
      keeper.x = 1130;
      keeper.y = 410;
      simulate(world, GOAL_BREAKAWAY_SECONDS, (w) => w.phase === PHASE_GOAL);
    }
    if (world.phase === PHASE_GOAL) {
      // Let the banner pop, but stop before the celebration resets the kickoff.
      simulate(world, 0.9);
    }
    return PHASE_PLAY;
  }
  if (name === 'dribble') {
    simulate(world, DRIBBLE_SECONDS);
    return PHASE_PLAY;
  }
  if (name === 'fulltime') {
    simulate(world, 130, (w) => w.phase === PHASE_FULLTIME);
    return PHASE_FULLTIME;
  }
  simulate(world, KICKOFF_SECONDS);
  return PHASE_PLAY;
}

export { createWorld };
