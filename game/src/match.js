// match.js — the match itself: clock, score, phases, goals, scenes.
// Phases: 'title' -> 'play' -> 'goal' (celebration) -> 'play' ... -> 'fulltime'.
// The clock runs one game-minute per real second, so a match ends.

import { MATCH_MINUTES, SECONDS_PER_MINUTE, CENTRE, PITCH } from './config.js';
import { createBall, resetBall } from './ball.js';
import { burstConfetti, crowdRoar } from './effects.js';

export function createMatch() {
  return {
    phase: 'title',
    clockSeconds: 0, // real seconds elapsed; one second is one game minute
    scoreHome: 0,
    scoreAway: 0,
    scorer: null, // player who scored the latest goal
    goalTimer: 0, // seconds left in the goal celebration
    lastGoalTeam: null,
    stats: { shotsHome: 0, shotsAway: 0, passesHome: 0, passesAway: 0, possessionHome: 0, possessionAway: 0 },
    events: [], // { minute, text } — the match story, newest last
  };
}

export function matchMinute(match) {
  return Math.min(MATCH_MINUTES, Math.floor(match.clockSeconds / SECONDS_PER_MINUTE));
}

export function clockText(match) {
  const m = matchMinute(match);
  return `${String(m).padStart(2, '0')}'`;
}

export function isFullTime(match) {
  return match.phase === 'fulltime';
}

export function registerShot(match, team) {
  if (team === 'home') match.stats.shotsHome += 1;
  else match.stats.shotsAway += 1;
}

export function registerPass(match, team) {
  if (team === 'home') match.stats.passesHome += 1;
  else match.stats.passesAway += 1;
}

// Reset every player to their formation spot and the ball to the centre.
export function kickoff(game) {
  const all = game.home.concat(game.away);
  for (const p of all) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0; p.vy = 0;
    p.moveX = 0; p.moveY = 0;
    p.faceX = p.team === 'home' ? 1 : -1;
    p.faceY = 0;
  }
  resetBall(game.ball);
  game.ball.owner = null;
}

export function startMatch(game) {
  game.match.phase = 'play';
  game.match.clockSeconds = 0;
  game.match.scoreHome = 0;
  game.match.scoreAway = 0;
  game.match.scorer = null;
  game.match.events = [];
  game.match.stats = { shotsHome: 0, shotsAway: 0, passesHome: 0, passesAway: 0, possessionHome: 0, possessionAway: 0 };
  kickoff(game);
  game.audio.whistle();
}

export function onGoal(game, team) {
  const m = game.match;
  const shooter = game.ball.lastTouchPlayer;
  if (team === 'home') m.scoreHome += 1;
  else m.scoreAway += 1;
  m.lastGoalTeam = team;
  // The scorer is the player who last touched the ball for that team.
  m.scorer = (shooter && shooter.team === team) ? shooter : pickScorer(game, team);
  m.events.push({
    minute: matchMinute(m),
    text: `GOOOL! ${m.scorer.name} (${team === 'home' ? 'Harimau Selatan' : 'Elang Biru'})`,
  });
  m.phase = 'goal';
  m.goalTimer = 3.2;
  burstConfetti(game.effects, team);
  crowdRoar(game.effects);
  game.audio.cheer();
  game.audio.horn();
  resetBall(game.ball);
}

function pickScorer(game, team) {
  const forwards = (team === 'home' ? game.home : game.away).filter((p) => p.role === 'FW');
  return forwards[forwards.length - 1] || (team === 'home' ? game.home[0] : game.away[0]);
}

export function updateMatch(game, dt) {
  const m = game.match;
  if (m.phase === 'play') {
    m.clockSeconds += dt;
    if (game.ball.owner) {
      if (game.ball.owner.team === 'home') m.stats.possessionHome += dt;
      else m.stats.possessionAway += dt;
    }
    if (matchMinute(m) >= MATCH_MINUTES) {
      m.phase = 'fulltime';
      game.audio.whistleLong();
      crowdRoar(game.effects);
    }
  } else if (m.phase === 'goal') {
    m.goalTimer -= dt;
    m.clockSeconds += dt * 0.25; // the clock barely moves during a celebration
    if (m.goalTimer <= 0) {
      m.phase = 'play';
      kickoff(game);
      game.audio.whistle();
    }
  }
}

// Deterministic screenshot scenes. Each one poses a real game state —
// the renderer draws exactly what the match holds, nothing staged in
// the drawing code.
export function applyScene(game, scene) {
  const m = game.match;
  startMatch(game);
  if (scene === 'kickoff') {
    // Three minutes in, not a static kickoff: the first pass is already
    // played, Dimas carries the ball upfield and both teams are moving.
    m.clockSeconds = 3;
    m.phase = 'play';
    const carrier = game.home.find((p) => p.name === 'Dimas Anggara');
    carrier.x = CENTRE.x - 40; carrier.y = CENTRE.y + 60;
    carrier.faceX = 1; carrier.faceY = 0;
    game.ball.owner = carrier;
    game.ball.lastTouch = 'home';
    game.controlled = carrier;
    const winger = game.home.find((p) => p.name === 'Fajar Nugroho');
    winger.x = CENTRE.x + 150; winger.y = CENTRE.y - 150;
    const presser = game.away.find((p) => p.name === 'Bara Laksana');
    presser.x = CENTRE.x + 180; presser.y = CENTRE.y - 120;
  } else if (scene === 'attack') {
    // Late match, 2-1, the home striker about to shoot: defenders and the
    // keeper are drawn in, the shot is a heartbeat away.
    m.clockSeconds = 78;
    m.scoreHome = 2;
    m.scoreAway = 1;
    m.events.push(
      { minute: 23, text: 'GOOOL! Dimas Anggara (Harimau Selatan)' },
      { minute: 41, text: 'GOOOL! Bara Laksana (Elang Biru)' },
      { minute: 66, text: 'GOOOL! Fajar Nugroho (Harimau Selatan)' },
    );
    m.stats.shotsHome = 9; m.stats.shotsAway = 6;
    m.stats.passesHome = 148; m.stats.passesAway = 121;
    const striker = game.home.find((p) => p.name === 'Fajar Nugroho');
    const winger = game.home.find((p) => p.name === 'Dimas Anggara');
    const df1 = game.away.find((p) => p.name === 'Arka Mahesa');
    const df2 = game.away.find((p) => p.name === 'Nanda Kusuma');
    const gk = game.away.find((p) => p.role === 'GK');
    striker.x = PITCH.x + PITCH.w - 280; striker.y = CENTRE.y - 25;
    striker.faceX = 1; striker.faceY = 0;
    winger.x = PITCH.x + PITCH.w - 420; winger.y = CENTRE.y + 140;
    // Defenders are drawn in but a stride away, so the frame holds its
    // shape for the first second: striker, lane, keeper, crowd.
    df1.x = PITCH.x + PITCH.w - 110; df1.y = CENTRE.y - 130;
    df2.x = PITCH.x + PITCH.w - 100; df2.y = CENTRE.y + 100;
    gk.x = PITCH.x + PITCH.w - 34; gk.y = CENTRE.y - 12;
    game.ball.owner = striker;
    game.ball.lastTouch = 'home';
    game.controlled = striker;
    m.phase = 'play';
  } else if (scene === 'goal') {
    // The ball has just crossed the line: confetti, roar, scorer running.
    m.clockSeconds = 79;
    m.scoreHome = 3;
    m.scoreAway = 1;
    m.events.push(
      { minute: 23, text: 'GOOOL! Dimas Anggara (Harimau Selatan)' },
      { minute: 41, text: 'GOOOL! Bara Laksana (Elang Biru)' },
      { minute: 66, text: 'GOOOL! Fajar Nugroho (Harimau Selatan)' },
      { minute: 79, text: 'GOOOL! Dimas Anggara (Harimau Selatan)' },
    );
    m.stats.shotsHome = 10; m.stats.shotsAway = 6;
    m.stats.passesHome = 196; m.stats.passesAway = 163;
    const scorer = game.home.find((p) => p.name === 'Dimas Anggara');
    m.scorer = scorer;
    m.lastGoalTeam = 'home';
    m.phase = 'goal';
    m.goalTimer = 3.2;
    scorer.x = PITCH.x + PITCH.w - 120; scorer.y = CENTRE.y - 90;
    game.ball.x = PITCH.x + PITCH.w - 8; game.ball.y = CENTRE.y + 10;
    game.ball.vx = 40; game.ball.vy = 20;
    burstConfetti(game.effects, 'home');
    crowdRoar(game.effects);
  } else if (scene === 'fulltime') {
    m.clockSeconds = 90;
    m.scoreHome = 3;
    m.scoreAway = 1;
    m.events.push(
      { minute: 23, text: 'GOOOL! Dimas Anggara (Harimau Selatan)' },
      { minute: 41, text: 'GOOOL! Bara Laksana (Elang Biru)' },
      { minute: 66, text: 'GOOOL! Fajar Nugroho (Harimau Selatan)' },
      { minute: 79, text: 'GOOOL! Dimas Anggara (Harimau Selatan)' },
    );
    m.stats.shotsHome = 12; m.stats.shotsAway = 7;
    m.stats.passesHome = 214; m.stats.passesAway = 178;
    m.stats.possessionHome = 96; m.stats.possessionAway = 74;
    m.phase = 'fulltime';
    // Players gather in the open thirds left and right of the result
    // panel, so the frame stays a living pitch around the panel.
    const spots = [
      [PITCH.x + 130, CENTRE.y - 160], [PITCH.x + 200, CENTRE.y + 40],
      [PITCH.x + 120, CENTRE.y + 190], [PITCH.x + 260, CENTRE.y - 40],
      [PITCH.x + 300, CENTRE.y + 150], [PITCH.x + PITCH.w - 130, CENTRE.y - 160],
      [PITCH.x + PITCH.w - 200, CENTRE.y + 40], [PITCH.x + PITCH.w - 120, CENTRE.y + 190],
      [PITCH.x + PITCH.w - 260, CENTRE.y - 40], [PITCH.x + PITCH.w - 300, CENTRE.y + 150],
    ];
    game.home.concat(game.away).forEach((p, i) => {
      p.x = spots[i][0];
      p.y = spots[i][1];
    });
    game.ball.x = CENTRE.x; game.ball.y = CENTRE.y;
  }
}
