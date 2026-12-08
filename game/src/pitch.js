// pitch.js — pitch geometry: bounds, goals, markings and helpers.
// Everything is measured in canvas pixels on the 1280x720 view.

import { PITCH, GOAL_MOUTH_HALF, GOAL_DEPTH, CENTRE } from './config.js';

export function goalLineX(side) {
  // side: 'left' or 'right'
  return side === 'left' ? PITCH.x : PITCH.x + PITCH.w;
}

export function goalMouth(side) {
  const x = goalLineX(side);
  return { x, top: CENTRE.y - GOAL_MOUTH_HALF, bottom: CENTRE.y + GOAL_MOUTH_HALF };
}

export function isInsideGoalMouth(y) {
  return y > CENTRE.y - GOAL_MOUTH_HALF && y < CENTRE.y + GOAL_MOUTH_HALF;
}

export function clampToPitch(x, y, margin = 14) {
  return {
    x: Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.w - margin, x)),
    y: Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.h - margin, y)),
  };
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// The markings render.js draws, as plain data so the pitch and the
// renderer agree on every line.
export function pitchMarkings() {
  const { x, y, w, h } = PITCH;
  const cx = CENTRE.x;
  const cy = CENTRE.y;
  const boxW = 150;
  const boxH = 300;
  const sixW = 62;
  const sixH = 176;
  return {
    outer: { x, y, w, h },
    halfway: { x1: cx, y1: y, x2: cx, y2: y + h },
    centreCircle: { x: cx, y: cy, r: 82 },
    centreSpot: { x: cx, y: cy, r: 5 },
    leftBox: { x, y: cy - boxH / 2, w: boxW, h: boxH },
    rightBox: { x: x + w - boxW, y: cy - boxH / 2, w: boxW, h: boxH },
    leftSix: { x, y: cy - sixH / 2, w: sixW, h: sixH },
    rightSix: { x: x + w - sixW, y: cy - sixH / 2, w: sixW, h: sixH },
    leftSpot: { x: x + 104, y: cy },
    rightSpot: { x: x + w - 104, y: cy },
    leftArc: { x: x + boxW, y: cy, r: 78 },
    rightArc: { x: x + w - boxW, y: cy, r: 78 },
    leftGoal: { x: x - GOAL_DEPTH, y: cy - GOAL_MOUTH_HALF, w: GOAL_DEPTH, h: GOAL_MOUTH_HALF * 2 },
    rightGoal: { x: x + w, y: cy - GOAL_MOUTH_HALF, w: GOAL_DEPTH, h: GOAL_MOUTH_HALF * 2 },
    cornerR: 14,
  };
}
