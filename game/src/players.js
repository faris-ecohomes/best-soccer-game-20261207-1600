// players.js — the two squads: who they are, where they stand, stamina.
// A player is a plain object; match.js and ai.js move it, render.js draws it.

import {
  PITCH, CENTRE, STAMINA_MAX, HOME_TEAM, AWAY_TEAM,
  HOME_SQUAD, AWAY_SQUAD,
} from './config.js';
import { clampToPitch } from './pitch.js';

// Formation anchors in "attacks right" coordinates, as fractions of the
// pitch. The away team mirrors them because it attacks left.
const FORMATION = {
  GK: { x: 0.045, y: 0.5 },
  DF: [
    { x: 0.26, y: 0.30 },
    { x: 0.26, y: 0.70 },
  ],
  FW: [
    { x: 0.48, y: 0.32 },
    { x: 0.48, y: 0.68 },
  ],
};

function anchorFor(team, def, indexAmongRole) {
  let frac;
  if (def.role === 'GK') frac = FORMATION.GK;
  else if (def.role === 'DF') frac = FORMATION.DF[indexAmongRole % FORMATION.DF.length];
  else frac = FORMATION.FW[indexAmongRole % FORMATION.FW.length];
  const fx = team.attackDir === 1 ? frac.x : 1 - frac.x;
  return {
    x: PITCH.x + fx * PITCH.w,
    y: PITCH.y + frac.y * PITCH.h,
  };
}

export function createPlayer(team, def, roleIndex) {
  const anchor = anchorFor(team, def, roleIndex);
  return {
    team: team.key,
    name: def.name,
    num: def.num,
    role: def.role,
    x: anchor.x,
    y: anchor.y,
    homeX: anchor.x,
    homeY: anchor.y,
    vx: 0,
    vy: 0,
    faceX: team.attackDir,
    faceY: 0,
    stamina: STAMINA_MAX,
    sprinting: false,
    kickCooldown: 0,
    tackleHold: 0, // seconds spent pressed against the ball carrier
    // AI steering target for this frame; the human-controlled player
    // ignores it and follows the keyboard instead.
    moveX: 0,
    moveY: 0,
    wantSprint: false,
  };
}

export function createSquads() {
  const counters = { GK: 0, DF: 0, FW: 0 };
  const home = HOME_SQUAD.map((def) => {
    const p = createPlayer(HOME_TEAM, def, counters[def.role]);
    counters[def.role] += 1;
    return p;
  });
  counters.GK = 0; counters.DF = 0; counters.FW = 0;
  const away = AWAY_SQUAD.map((def) => {
    const p = createPlayer(AWAY_TEAM, def, counters[def.role]);
    counters[def.role] += 1;
    return p;
  });
  return { home, away };
}

export function allPlayers(game) {
  return game.home.concat(game.away);
}

export function teamOf(game, key) {
  return key === 'home' ? game.home : game.away;
}

export function goalkeeperOf(game, key) {
  return teamOf(game, key).find((p) => p.role === 'GK');
}

export function outfieldOf(game, key) {
  return teamOf(game, key).filter((p) => p.role !== 'GK');
}

// Move a player by its steering vector, with stamina-gated sprint speed.
export function stepPlayer(p, dt, baseSpeed, sprintSpeed) {
  const len = Math.hypot(p.moveX, p.moveY);
  let speed = baseSpeed;
  p.sprinting = false;
  if (len > 0.01) {
    const wantSprint = p.wantSprint && p.stamina > 1;
    if (wantSprint) {
      speed = sprintSpeed;
      p.sprinting = true;
      p.stamina = Math.max(0, p.stamina - 26 * dt);
    } else {
      p.stamina = Math.min(STAMINA_MAX, p.stamina + 15 * dt);
    }
    // A tired player is slower even at a walk.
    speed *= 0.72 + 0.28 * (p.stamina / STAMINA_MAX);
    const nx = p.moveX / len;
    const ny = p.moveY / len;
    p.x += nx * speed * dt;
    p.y += ny * speed * dt;
    p.faceX = nx;
    p.faceY = ny;
  } else {
    p.stamina = Math.min(STAMINA_MAX, p.stamina + 15 * dt);
  }
  if (p.kickCooldown > 0) p.kickCooldown -= dt;
  const clamped = clampToPitch(p.x, p.y, 12);
  p.x = clamped.x;
  p.y = clamped.y;
}

// The nearest outfield player of a team to a point — the one the human
// controls, and the one the AI presses with.
export function nearestOutfield(players, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
