// config.js — every fixed number and name of Cakrawala Cup lives here.
// Nothing in this file is copied from any other game: teams, players,
// stadium and kit colours are original to this entry.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The pitch rectangle on the 1280x720 canvas. Stands sit above and below it.
export const PITCH = { x: 80, y: 118, w: 1120, h: 532 };
export const GOAL_MOUTH_HALF = 72; // goal mouth height is 144
export const GOAL_DEPTH = 30;
export const CENTRE = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

// A full match lasts 90 game-minutes; one real second is one game-minute,
// so a whole match fits in about ninety seconds of play.
export const MATCH_MINUTES = 90;
export const SECONDS_PER_MINUTE = 1;

// Player movement (canvas pixels per second).
export const WALK_SPEED = 235;
export const SPRINT_SPEED = 330;
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN_PER_SEC = 26;
export const STAMINA_REGEN_PER_SEC = 15;

// Ball physics.
export const BALL_FRICTION = 0.55; // per second, exponential damping
export const BALL_MAX_SPEED = 980;
export const PASS_SPEED = 620;
export const SHOT_SPEED = 880;
export const BALL_RADIUS = 9;

export const STADIUM = {
  name: 'Stadion Cakrawala',
  city: 'Kota Cakrawala',
  capacity: 18500,
};

export const HOME_TEAM = {
  key: 'home',
  name: 'Harimau Selatan',
  short: 'HARIMAU',
  shirt: '#e63946',
  shirtTrim: '#ffd166',
  shorts: '#1d3557',
  socks: '#e63946',
  attackDir: 1, // attacks the right-hand goal
};

export const AWAY_TEAM = {
  key: 'away',
  name: 'Elang Biru',
  short: 'ELANG',
  shirt: '#2a6fd6',
  shirtTrim: '#ffffff',
  shorts: '#f4f4f4',
  socks: '#2a6fd6',
  attackDir: -1, // attacks the left-hand goal
};

// Ten named players, five per side. Numbers and roles are part of the game.
export const HOME_SQUAD = [
  { name: 'Yoga Santoso', num: 1, role: 'GK' },
  { name: 'Bimo Prasetyo', num: 4, role: 'DF' },
  { name: 'Raka Wijaya', num: 3, role: 'DF' },
  { name: 'Dimas Anggara', num: 10, role: 'FW' },
  { name: 'Fajar Nugroho', num: 9, role: 'FW' },
];

export const AWAY_SQUAD = [
  { name: 'Gilang Ramadhan', num: 1, role: 'GK' },
  { name: 'Arka Mahesa', num: 5, role: 'DF' },
  { name: 'Nanda Kusuma', num: 2, role: 'DF' },
  { name: 'Saka Pratama', num: 11, role: 'FW' },
  { name: 'Bara Laksana', num: 7, role: 'FW' },
];

export const GAME_TITLE = 'CAKRAWALA CUP';
export const GAME_SUBTITLE = 'Sepak Bola 5 lawan 5 — Stadion Cakrawala';
