// ── Player Sprite Animation Controller ──
// Selects correct sprite frame and renders at camera-relative position

import { gameState } from '../../core/state.js';
import { generatePlayerSprite, SPRITE_W, SPRITE_H } from './sprite.js';
import {
  isPlayerMoving,
  getMoveProgress,
  getStepCount,
  getPlayerPixelX,
  getPlayerPixelY,
  STEP_FRAMES,
} from './movement.js';
import { getCameraX, getCameraY } from '../map/map-engine.js';
import type { Direction } from '../../types/index.js';

const TILE_SIZE = 16;

// Row indices in the spritesheet (matches sprite.ts layout)
const DIR_ROW: Record<Direction, number> = {
  down: 0,
  left: 1,
  right: 2,
  up: 3,
};

/** Get the current animation frame column (0=stand, 1=walkA, 2=walkB) */
function getFrameCol(): number {
  if (!isPlayerMoving()) return 0; // Standing

  const progress = getMoveProgress();
  const step = getStepCount();

  // During a step, alternate between walkA(1) and walkB(2) based on step count
  // First half of step: one walk frame, second half: the other
  const halfStep = Math.floor(STEP_FRAMES / 2);
  const inFirstHalf = progress < halfStep;

  if (step % 2 === 0) {
    return inFirstHalf ? 1 : 2;
  } else {
    return inFirstHalf ? 2 : 1;
  }
}

/** Render the player sprite at the correct screen position */
export function renderPlayer(ctx: CanvasRenderingContext2D): void {
  const sprite = generatePlayerSprite();

  const row = DIR_ROW[gameState.player.facing];
  const col = getFrameCol();

  // Source rectangle in spritesheet
  const sx = col * SPRITE_W;
  const sy = row * SPRITE_H;

  // Player pixel position in world space
  const worldX = getPlayerPixelX();
  const worldY = getPlayerPixelY();

  // Convert to screen space (relative to camera)
  // Sprite is 16x24 but occupies a 16x16 tile — offset Y by -8 so feet align with tile
  const screenX = worldX - getCameraX();
  const screenY = worldY - getCameraY() - (SPRITE_H - TILE_SIZE);

  ctx.drawImage(
    sprite,
    sx, sy, SPRITE_W, SPRITE_H,
    screenX, screenY, SPRITE_W, SPRITE_H
  );
}
