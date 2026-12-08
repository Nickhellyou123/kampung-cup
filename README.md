# KAMPUNG CUP — Street Soccer at Dusk

A 3v3 street soccer game on a dirt village pitch at dusk: floodlights, dust,
spectators at the edge, and a 120-second match. Red (Kampung Nusa) vs Blue
(Kampung Sari). First to 3 goals, or most goals at full time.

## Play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and open
http://localhost:8080.

- **Move:** WASD or arrow keys (or click a spot on the pitch to run there)
- **Shoot:** Space
- **Pass:** X
- **Sprint:** Shift (drains stamina)
- **Start / restart:** Enter — **Mute:** M

## How it is built

Plain static files under `game/` — no build step, no network request, no
library. Canvas 2D with a fixed 1280x720 logical field, a fixed-step
simulation, seeded deterministic screenshot scenes (`?shot=kickoff|goal|
dribble|fulltime&seed=1`), and synthesized WebAudio sounds (whistle, kick,
crowd cheer).

`main.ts` hands the game in: it copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the kit's vendored library.
