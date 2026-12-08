// effects.js — celebrations and the crowd's mood: confetti bursts,
// the roar level that makes the stands jump, and floating goal text.
// All randomness here is seeded, so a scene renders identically each load.

import { makeRng } from './random.js';
import { PITCH, CENTRE } from './config.js';

const CONFETTI_COLORS = ['#ffd166', '#e63946', '#2a6fd6', '#ffffff', '#06d6a0', '#ff8fa3'];

export function createEffects() {
  return {
    confetti: [], // {x,y,vx,vy,rot,vr,color,size,life}
    crowdExcite: 0, // 0 calm .. 1 roaring; decays back toward a base hum
    goalFlash: 0, // seconds left of the white flash on a goal
    rng: makeRng(20261207),
  };
}

export function burstConfetti(effects, team) {
  const rng = effects.rng;
  const originX = team === 'home' ? PITCH.x + PITCH.w - 60 : PITCH.x + 60;
  for (let i = 0; i < 160; i++) {
    effects.confetti.push({
      x: originX + (rng() - 0.5) * 260,
      y: CENTRE.y - 120 + (rng() - 0.5) * 160,
      vx: (rng() - 0.5) * 260,
      vy: -40 - rng() * 260,
      rot: rng() * Math.PI * 2,
      vr: (rng() - 0.5) * 12,
      color: CONFETTI_COLORS[Math.floor(rng() * CONFETTI_COLORS.length)],
      size: 4 + rng() * 6,
      life: 2.2 + rng() * 1.2,
    });
  }
  effects.goalFlash = 0.35;
}

export function crowdRoar(effects) {
  effects.crowdExcite = 1;
}

export function updateEffects(effects, dt, ballMovingFast) {
  // The crowd hums louder when the ball flies near a goal.
  const base = ballMovingFast ? 0.45 : 0.18;
  effects.crowdExcite += (base - effects.crowdExcite) * Math.min(1, dt * 0.8);
  if (effects.goalFlash > 0) effects.goalFlash -= dt;
  for (const c of effects.confetti) {
    c.vy += 300 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
    c.life -= dt;
  }
  effects.confetti = effects.confetti.filter((c) => c.life > 0 && c.y < 720);
}
