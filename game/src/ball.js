// ball.js — the ball: free physics, dribbling, passing, shooting, goals.
// The ball knows nothing about the score; match.js decides what a goal means.

import {
  PITCH, CENTRE, BALL_FRICTION, BALL_MAX_SPEED, BALL_RADIUS,
  PASS_SPEED, SHOT_SPEED,
} from './config.js';
import { goalMouth, isInsideGoalMouth } from './pitch.js';

export function createBall() {
  return {
    x: CENTRE.x, y: CENTRE.y, z: 0,
    vx: 0, vy: 0, vz: 0,
    owner: null, // the player dribbling it, or null while it travels
    lastTouch: null, // team key of the last player to touch it
    lastTouchPlayer: null, // the player who last touched it
    spin: 0,
  };
}

export function resetBall(ball) {
  ball.x = CENTRE.x;
  ball.y = CENTRE.y;
  ball.z = 0;
  ball.vx = 0; ball.vy = 0; ball.vz = 0;
  ball.owner = null;
  ball.lastTouch = null;
  ball.lastTouchPlayer = null;
}

// Kick the ball toward a point. lift 0..1 raises it off the ground so a
// shot visibly rises; the shadow stays on the grass so the eye can track it.
export function kickBall(ball, tx, ty, speed, lift, kicker) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  const s = Math.min(speed, BALL_MAX_SPEED);
  ball.vx = (dx / len) * s;
  ball.vy = (dy / len) * s;
  ball.vz = lift * 260;
  ball.owner = null;
  if (kicker) {
    ball.lastTouch = kicker.team;
    ball.lastTouchPlayer = kicker;
  }
}

export function passBall(ball, from, target) {
  // Lead the receiver slightly so the pass travels to where they run.
  const tx = target.x + target.vx * 0.25;
  const ty = target.y + target.vy * 0.25;
  kickBall(ball, tx, ty, PASS_SPEED, 0.12, from);
}

export function shootBall(ball, from, goalX, goalY) {
  kickBall(ball, goalX, goalY, SHOT_SPEED, 0.55, from);
}

// Returns 'home' when the ball crossed the away goal line (home scored),
// 'away' when it crossed the home goal line, or null.
export function updateBall(ball, dt) {
  if (ball.owner) {
    // Dribble: the ball rides a step ahead of its owner's facing.
    const o = ball.owner;
    ball.x = o.x + o.faceX * 22;
    ball.y = o.y + o.faceY * 22;
    ball.z = 0;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
    return null;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) ball.vz -= 620 * dt;
  if (ball.z < 0) { ball.z = 0; ball.vz = 0; }
  const damp = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;

  // Goal lines: only the mouth lets the ball through, and only while it
  // is low enough to be under the crossbar.
  const mouth = { top: CENTRE.y - 72, bottom: CENTRE.y + 72 };
  if (ball.x < PITCH.x - 4 && ball.z < 46) {
    if (ball.y > mouth.top && ball.y < mouth.bottom) return 'away';
    ball.x = PITCH.x - 4;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x > PITCH.x + PITCH.w + 4 && ball.z < 46) {
    if (ball.y > mouth.top && ball.y < mouth.bottom) return 'home';
    ball.x = PITCH.x + PITCH.w + 4;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  if (ball.y < PITCH.y + BALL_RADIUS) {
    ball.y = PITCH.y + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > PITCH.y + PITCH.h - BALL_RADIUS) {
    ball.y = PITCH.y + PITCH.h - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  // Goal posts: the ball glances off them instead of passing through.
  for (const py of [mouth.top, mouth.bottom]) {
    for (const px of [PITCH.x, PITCH.x + PITCH.w]) {
      const d = Math.hypot(ball.x - px, ball.y - py);
      if (d < BALL_RADIUS + 5 && d > 0.01) {
        const nx = (ball.x - px) / d;
        const ny = (ball.y - py) / d;
        ball.x = px + nx * (BALL_RADIUS + 5);
        ball.y = py + ny * (BALL_RADIUS + 5);
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 2 * dot * nx;
          ball.vy -= 2 * dot * ny;
          ball.vx *= 0.7; ball.vy *= 0.7;
        }
      }
    }
  }
  return null;
}

// A loose ball is collected by the first player close enough to trap it.
export function tryCollect(ball, players) {
  if (ball.owner || ball.z > 26) return null;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 560) return null; // too hot to trap; it must be slowed first
  for (const p of players) {
    if (Math.hypot(p.x - ball.x, p.y - ball.y) < 26) {
      ball.owner = p;
      ball.lastTouch = p.team;
      ball.lastTouchPlayer = p;
      return p;
    }
  }
  return null;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

// Where the ball is drawn: a dribbled ball rides a step ahead of its
// owner, so the picture always agrees with who holds it — even on a
// frozen frame, where no update step runs to move it there.
export function ballScreenPos(ball) {
  if (ball.owner) {
    return {
      x: ball.owner.x + ball.owner.faceX * 22,
      y: ball.owner.y + ball.owner.faceY * 22,
    };
  }
  return { x: ball.x, y: ball.y };
}
