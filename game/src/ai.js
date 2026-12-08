// ai.js — the brains of the other nine players and the goalkeepers.
// Teammates hold shape and support, opponents press and cover, keepers
// guard their line and dive at shots. The human's player is never steered
// here; input.js owns that one.

import { PITCH, CENTRE, WALK_SPEED } from './config.js';
import { nearestOutfield, goalkeeperOf, outfieldOf } from './players.js';
import { passBall, shootBall, ballSpeed } from './ball.js';
import { registerShot } from './match.js';

function steerToward(p, tx, ty, sprint = false) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 6) { p.moveX = 0; p.moveY = 0; return; }
  p.moveX = dx / d;
  p.moveY = dy / d;
  p.wantSprint = sprint;
}

function stop(p) {
  p.moveX = 0; p.moveY = 0; p.wantSprint = false;
}

// The best pass: the teammate furthest upfield who is not tightly marked.
export function choosePassTarget(carrier, teammates, opponents) {
  let best = null;
  let bestScore = -Infinity;
  for (const t of teammates) {
    if (t === carrier) continue;
    let nearestOpp = Infinity;
    for (const o of opponents) {
      nearestOpp = Math.min(nearestOpp, Math.hypot(o.x - t.x, o.y - t.y));
    }
    const forward = (t.x - carrier.x) * carrier.faceX;
    const score = forward * 1.2 + nearestOpp * 0.9 - Math.hypot(t.x - carrier.x, t.y - carrier.y) * 0.25;
    if (score > bestScore) { bestScore = score; best = t; }
  }
  return best;
}

function decideKeeper(p, game) {
  const ball = game.ball;
  const ownGoalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
  // Stand on the line between the goal centre and the ball.
  const guardX = ownGoalX + (p.team === 'home' ? 26 : -26);
  const guardY = CENTRE.y + (ball.y - CENTRE.y) * 0.55;
  let tx = guardX;
  let ty = guardY;
  // Dive: a fast ball heading for our goal gets a sprinting keeper.
  const towardGoal = p.team === 'home' ? ball.vx < -260 : ball.vx > 260;
  const close = Math.abs(ball.x - ownGoalX) < 330;
  if (ball.owner === null && towardGoal && close && ball.z < 40) {
    const timeToLine = Math.abs((ownGoalX - ball.x) / (ball.vx || 1));
    tx = ball.x + ball.vx * Math.min(timeToLine, 0.45);
    ty = ball.y + ball.vy * Math.min(timeToLine, 0.45);
    steerToward(p, tx, ty, true);
    return;
  }
  // A loose ball near the box: come and claim it.
  if (ball.owner === null && ballSpeed(ball) < 240 &&
      Math.hypot(ball.x - ownGoalX, ball.y - CENTRE.y) < 210) {
    steerToward(p, ball.x, ball.y, true);
    return;
  }
  steerToward(p, tx, ty, false);
}

function decideOutfield(p, game) {
  const ball = game.ball;
  const myTeam = p.team === 'home' ? game.home : game.away;
  const foes = p.team === 'home' ? game.away : game.home;
  const ourGoalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
  const theirGoalX = p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  const iHaveBall = ball.owner === p;
  const weHaveBall = ball.owner && ball.owner.team === p.team;

  if (iHaveBall) {
    // Dribble upfield. Only a presser standing in our path makes us
    // sidestep; a chaser behind us is outrun, not feared.
    let tx = theirGoalX;
    let ty = CENTRE.y + (p.y - CENTRE.y) * 0.4;
    let presser = null;
    let pressD = Infinity;
    for (const o of foes) {
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < pressD) { pressD = d; presser = o; }
    }
    const distToGoal = Math.hypot(theirGoalX - p.x, CENTRE.y - p.y);
    const frontal = presser && pressD < 90 &&
      ((presser.x - p.x) * p.faceX + (presser.y - p.y) * p.faceY) / pressD > 0.3;
    if (frontal) {
      // Sidestep the block, then look to pass if they stay on us.
      const away = Math.atan2(p.y - presser.y, p.x - presser.x);
      tx = p.x + Math.cos(away) * 120 + (theirGoalX - p.x) * 0.3;
      ty = p.y + Math.sin(away) * 120;
      if (pressD < 26 && p.kickCooldown <= 0) {
        const target = choosePassTarget(p, outfieldOf(game, p.team), foes);
        if (target) {
          passBall(ball, p, target);
          p.kickCooldown = 0.6;
          stop(p);
          return;
        }
      }
    }
    if (distToGoal < 300 && p.kickCooldown <= 0) {
      // In range: shoot at the far corner.
      const cornerY = CENTRE.y + (p.y < CENTRE.y ? 46 : -46);
      shootBall(ball, p, theirGoalX, cornerY);
      registerShot(game.match, p.team);
      game.audio.kick(true);
      p.kickCooldown = 1.2;
      stop(p);
      return;
    }
    steerToward(p, tx, ty, distToGoal > 420);
    return;
  }

  if (weHaveBall) {
    // Support: hold a lane upfield, spread from the carrier.
    const carrier = ball.owner;
    const spread = p.homeX + (carrier.x - p.homeX) * 0.35;
    const laneY = p.homeY + (carrier.y - CENTRE.y) * 0.25;
    const tx = Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.w - 40, spread));
    steerToward(p, tx, laneY, false);
    return;
  }

  // Defending: the closest presses, the second contains goal-side so the
  // carrier cannot simply run past the press, the rest drop into shape.
  const myOut = outfieldOf(game, p.team);
  const sorted = myOut.slice().sort((a, b) =>
    Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
  const ballLoose = ball.owner === null;
  const theyHaveIt = ball.owner && ball.owner.team !== p.team;
  if (sorted[0] === p && (ballLoose || theyHaveIt)) {
    steerToward(p, ball.x, ball.y, true);
    return;
  }
  if (sorted[1] === p && theyHaveIt) {
    // Contain: stand goal-side of the carrier, cutting the lane to goal.
    const carrier = ball.owner;
    const cx = carrier.x + (ourGoalX - carrier.x) * 0.22;
    const cy = carrier.y + (CENTRE.y - carrier.y) * 0.22;
    steerToward(p, cx, cy, false);
    return;
  }
  // Cover: between the ball and our goal, near our shape.
  const coverX = p.homeX * 0.55 + ball.x * 0.25 + ourGoalX * 0.2;
  const coverY = p.homeY * 0.6 + ball.y * 0.4;
  steerToward(p, coverX, coverY, false);
}

// Steer every player the human is not controlling.
export function decideAi(game, dt) {
  void dt;
  const all = game.home.concat(game.away);
  for (const p of all) {
    if (p === game.controlled) continue;
    if (p.role === 'GK') decideKeeper(p, game);
    else decideOutfield(p, game);
  }
}

// Pick the human's player: the nearest home outfield player to the ball.
export function updateControlled(game) {
  if (game.autoplay) { game.controlled = null; return; }
  const c = nearestOutfield(game.home, game.ball.x, game.ball.y);
  if (c && c !== game.controlled) game.controlled = c;
}
