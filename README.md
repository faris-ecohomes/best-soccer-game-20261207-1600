# Cakrawala Cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/faris-ecohomes/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/faris-ecohomes/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A 5v5 soccer game that plays offline in a desktop browser from static files.
No network requests, no libraries — just HTML, CSS and vanilla JavaScript
on canvas. **Harimau Selatan vs Elang Biru** at Stadion Cakrawala: 10 named
players, a 90-minute match (1 real second = 1 match minute) that ends at
FULL-TIME with scorers and match statistics.

## How to play

- **Move:** WASD or arrow keys. **Sprint:** SHIFT (uses stamina).
- **Pass:** SPACE — a golden pass line shows where the ball will go.
- **Shoot:** ENTER, or click the mouse to shoot toward the cursor.
- The player you control is the Harimau nearest the ball (yellow ring +
  name + stamina bar). Teammates and opponents are AI: pressing, containing,
  goalkeeper dives. Tackles only work from in front of the dribble.
- Goals trigger a GOOOL! banner, confetti and a jumping crowd. Sounds are
  synthesized with WebAudio — no audio files.

Serve `game/` with any static server and open `index.html`, or run
`node serve.ts` from the kit's starter layout. Deterministic scenes for
screenshots: `?scene=kickoff|attack|goal|fulltime` (`&still=1` freezes a
photo pose; `?autoplay=1` lets both teams play themselves).
