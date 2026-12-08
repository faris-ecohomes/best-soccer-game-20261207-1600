// main.js — boot and the game loop: input, AI, physics, match, render.
// The loop owns no game rules itself; it wires the one-job modules
// together and keeps the frame time bounded.

import { VIEW_W, VIEW_H, PITCH, CENTRE, WALK_SPEED, SPRINT_SPEED } from './config.js';
import { createSquads, stepPlayer, allPlayers } from './players.js';
import { createBall, updateBall, tryCollect, passBall, shootBall, ballSpeed } from './ball.js';
import { createMatch, startMatch, updateMatch, onGoal, applyScene } from './match.js';
import { createInput, attachInput, moveVector, actionPressed, anyStartPressed, endFrame } from './input.js';
import { decideAi, updateControlled, choosePassTarget } from './ai.js';
import { createEffects, updateEffects } from './effects.js';
import { createAudio, bindAudio } from './audio.js';
import { drawGame } from './render.js';
import { registerPass, registerShot } from './match.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const squads = createSquads();
const game = {
  home: squads.home,
  away: squads.away,
  ball: createBall(),
  match: createMatch(),
  input: createInput(),
  effects: createEffects(),
  audio: bindAudio(createAudio()),
  controlled: null,
  autoplay: false,
  selftest: false,
  time: 0,
};
window.__game = game;

attachInput(game.input, canvas);

const params = new URLSearchParams(window.location.search);
const scene = params.get('scene');
game.autoplay = params.get('autoplay') === '1';
game.selftest = params.get('selftest') === '1';
// still=1 freezes the simulation on a posed scene so a screenshot shows
// exactly the chosen state: the players, the ball and the scoreboard as
// the scene set them. It is a photo mode, not a different render path —
// the same drawGame draws the same live state, only the clock of the
// simulation is held. Goal and full-time scenes hold still on their own
// (their phases step no players), so they do not need it.
const still = params.get('still') === '1';

if (scene && ['kickoff', 'attack', 'goal', 'fulltime'].includes(scene)) {
  applyScene(game, scene);
} else if (game.selftest) {
  startMatch(game);
  game.match.clockSeconds = 82; // eight game-minutes from the whistle: time to attack
} else if (game.autoplay) {
  startMatch(game);
}

function humanTurn(dt) {
  const c = game.controlled;
  if (!c) return;
  const mv = moveVector(game.input);
  c.moveX = mv.x;
  c.moveY = mv.y;
  c.wantSprint = game.input.keys.has('Shift');
  const ball = game.ball;
  if (ball.owner === c) {
    if (actionPressed(game.input, 'pass')) {
      const foes = game.away;
      const target = choosePassTarget(c, game.home, foes);
      if (target) {
        passBall(ball, c, target);
        registerPass(game.match, 'home');
        game.audio.kick(false);
        c.kickCooldown = 0.5;
      }
    } else if (actionPressed(game.input, 'shoot')) {
      shootAtGoal(c, CENTRE.y + (c.y < CENTRE.y ? 44 : -44));
    } else if (game.input.mouseClicked) {
      // Click shoots toward the pointer's height on the goal line.
      const aimY = Math.max(CENTRE.y - 60, Math.min(CENTRE.y + 60, game.input.mouseY));
      shootAtGoal(c, aimY);
    }
  }
}

// Tackling: a defender who gets in FRONT of the dribbling carrier —
// between the carrier and where they are running — pokes the ball loose.
// A chaser from behind cannot steal it, so positioning beats chasing and
// a carrier who beats their marker can still shoot.
function tryTackle(game, dt) {
  void dt;
  const ball = game.ball;
  const carrier = ball.owner;
  if (!carrier) return;
  const foes = carrier.team === 'home' ? game.away : game.home;
  const fx = carrier.faceX;
  const fy = carrier.faceY;
  for (const f of foes) {
    if (f.kickCooldown > 0) continue;
    const dx = f.x - carrier.x;
    const dy = f.y - carrier.y;
    const d = Math.hypot(dx, dy);
    if (d < 24 && d > 0.01) {
      const dot = (dx / d) * fx + (dy / d) * fy;
      if (dot > 0.35) {
        ball.owner = null;
        ball.vx = (dx / d) * 300;
        ball.vy = (dy / d) * 300;
        ball.lastTouch = f.team;
        ball.lastTouchPlayer = f;
        f.kickCooldown = 1.0;
        game.audio.kick(false);
        return;
      }
    }
  }
}

function shootAtGoal(shooter, aimY) {
  const goalX = PITCH.x + PITCH.w;
  shootBall(game.ball, shooter, goalX, aimY);
  registerShot(game.match, shooter.team);
  game.audio.kick(true);
  shooter.kickCooldown = 1.0;
}

// Self-test bot: chases the ball, dribbles upfield, shoots in range.
// It drives the same code paths a human uses — no shortcuts.
function selftestDrive() {
  const c = game.controlled;
  if (!c) return;
  const ball = game.ball;
  const goalX = PITCH.x + PITCH.w;
  if (ball.owner === c) {
    const dGoal = Math.hypot(goalX - c.x, CENTRE.y - c.y);
    if (dGoal < 420 && c.kickCooldown <= 0) {
      shootAtGoal(c, CENTRE.y + (c.y < CENTRE.y ? 44 : -44));
      c.moveX = 0; c.moveY = 0;
      return;
    }
    // Pressed hard? Pass instead of dribbling into the tackle.
    let nearestFoe = Infinity;
    for (const o of game.away) nearestFoe = Math.min(nearestFoe, Math.hypot(o.x - c.x, o.y - c.y));
    if (nearestFoe < 75 && c.kickCooldown <= 0) {
      const target = choosePassTarget(c, game.home, game.away);
      if (target) {
        passBall(ball, c, target);
        registerPass(game.match, 'home');
        game.audio.kick(false);
        c.kickCooldown = 0.5;
        return;
      }
    }
    const dx = goalX - c.x;
    const dy = (CENTRE.y + (c.y - CENTRE.y) * 0.3) - c.y;
    const len = Math.hypot(dx, dy) || 1;
    c.moveX = dx / len; c.moveY = dy / len;
    c.wantSprint = dGoal > 200;
  } else if (ball.owner === null) {
    const dx = ball.x - c.x;
    const dy = ball.y - c.y;
    const len = Math.hypot(dx, dy) || 1;
    c.moveX = dx / len; c.moveY = dy / len;
    c.wantSprint = len > 200;
  } else {
    // Opponent has it: press the carrier.
    const dx = ball.x - c.x;
    const dy = ball.y - c.y;
    const len = Math.hypot(dx, dy) || 1;
    c.moveX = dx / len; c.moveY = dy / len;
    c.wantSprint = true;
  }
}

const selftestData = { frames: 0, shots: 0, maxBallSpeed: 0, ballTravel: 0 };
let lastBallX = game.ball.x;
let lastBallY = game.ball.y;

// One simulation step: title, live play, goal celebration, full-time.
function updateGame(game, dt, input) {
  const m = game.match;
  if (m.phase === 'title') {
    if (anyStartPressed(input)) {
      game.audio.unlock();
      startMatch(game);
    }
  } else if (m.phase === 'fulltime') {
    if (actionPressed(input, 'shoot') || actionPressed(input, 'pass') || input.mouseClicked) {
      startMatch(game);
    }
  } else {
    // Live play (or a goal celebration, where players hold still).
    if (m.phase === 'play') {
      updateControlled(game);
      if (game.selftest) selftestDrive();
      else humanTurn(dt);
      decideAi(game, dt);
      const players = allPlayers(game);
      for (const p of players) stepPlayer(p, dt, WALK_SPEED, SPRINT_SPEED);
      const goalTeam = updateBall(game.ball, dt);
      if (goalTeam) {
        onGoal(game, goalTeam);
      } else {
        tryCollect(game.ball, players);
        tryTackle(game, dt);
      }
      updateMatch(game, dt);
    } else if (m.phase === 'goal') {
      updateMatch(game, dt);
    }
    updateEffects(game.effects, dt, ballSpeed(game.ball) > 520);
    if (game.selftest) {
      selftestData.frames += 1;
      selftestData.shots = m.stats.shotsHome + m.stats.shotsAway;
      selftestData.maxBallSpeed = Math.max(selftestData.maxBallSpeed, ballSpeed(game.ball));
      selftestData.ballTravel += Math.hypot(game.ball.x - lastBallX, game.ball.y - lastBallY);
      lastBallX = game.ball.x;
      lastBallY = game.ball.y;
      // Progress hook: the self-test report is readable at any moment.
      const prog = document.getElementById('selftest');
      if (prog) {
        prog.textContent = JSON.stringify({
          phase: m.phase,
          clock: Math.round(m.clockSeconds * 10) / 10,
          scoreHome: m.scoreHome,
          scoreAway: m.scoreAway,
          frames: selftestData.frames,
          shots: selftestData.shots,
        });
      }
    }
  }

  if (game.selftest && m.phase === 'fulltime') {
    const el = document.getElementById('selftest');
    const result = {
      ended: true,
      scoreHome: m.scoreHome,
      scoreAway: m.scoreAway,
      shots: selftestData.shots,
      frames: selftestData.frames,
      maxBallSpeed: Math.round(selftestData.maxBallSpeed),
      ballTravel: Math.round(selftestData.ballTravel),
      events: m.events.length,
    };
    if (el) el.textContent = JSON.stringify(result);
    document.title = `SELFTEST ${JSON.stringify(result)}`;
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.001, (now - (frame._last || now)) / 1000));
  frame._last = now;
  game.time += dt;
  if (!still) {
    updateGame(game, dt, game.input);
  }
  drawGame(ctx, game, game.time);
  endFrame(game.input);
}

requestAnimationFrame(frame);
