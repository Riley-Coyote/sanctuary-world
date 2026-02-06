// ── Grid-locked Player Movement ──
// Press direction -> walk exactly one tile (16px) over ~12 frames (200ms)
// Holding the key queues the next step immediately

import { gameState } from '../../core/state.js';
import { isPressed, isJustPressed } from '../../core/input.js';
import type { GameButton } from '../../core/input.js';
import { canMoveTo, registerOccupant, updateOccupant } from '../map/collision.js';
import { findStepWarp, executeWarp } from '../interiors/warps.js';
import type { Direction } from '../../types/index.js';

const PLAYER_ID = 'player';

const TILE_SIZE = 16;
const STEP_FRAMES = 12; // ~200ms at 60fps

// Movement state
let moving = false;
let sourceX = 0;
let sourceY = 0;
let targetX = 0;
let targetY = 0;
let moveProgress = 0;
let stepCount = 0; // Alternates walk frames between steps

/** Check if a button is held OR was just pressed this frame */
function isActive(button: GameButton): boolean {
  return isPressed(button) || isJustPressed(button);
}

/** Get the direction input currently being pressed, if any */
function getDirectionInput(): Direction | null {
  if (isActive('up')) return 'up';
  if (isActive('down')) return 'down';
  if (isActive('left')) return 'left';
  if (isActive('right')) return 'right';
  return null;
}

/** Try to start a step in the given direction */
function tryStep(dir: Direction): boolean {
  let nx = gameState.player.x;
  let ny = gameState.player.y;

  if (dir === 'up') ny -= 1;
  else if (dir === 'down') ny += 1;
  else if (dir === 'left') nx -= 1;
  else if (dir === 'right') nx += 1;

  gameState.player.facing = dir;

  if (!canMoveTo(nx, ny, PLAYER_ID)) return false;

  // Begin step
  sourceX = gameState.player.x;
  sourceY = gameState.player.y;
  targetX = nx;
  targetY = ny;
  moveProgress = 0;
  moving = true;
  gameState.player.isMoving = true;
  stepCount++;
  return true;
}

/** Register player's initial position as an occupant */
export function initPlayerOccupant(): void {
  registerOccupant(PLAYER_ID, gameState.player.x, gameState.player.y);
}

/** Call once per game tick */
export function updateMovement(): void {
  if (moving) {
    moveProgress++;

    if (moveProgress >= STEP_FRAMES) {
      // Step complete — snap to target tile
      gameState.player.x = targetX;
      gameState.player.y = targetY;
      updateOccupant(PLAYER_ID, targetX, targetY);
      moving = false;
      gameState.player.isMoving = false;

      // Check for step-triggered warps (e.g. door mats in interiors)
      const warp = findStepWarp(targetX, targetY);
      if (warp) {
        executeWarp(warp);
        return;
      }

      // If direction key is still held, immediately start the next step
      const dir = getDirectionInput();
      if (dir) {
        tryStep(dir);
      }
    }
  } else {
    // Not moving — check for new input
    // justPressed gets priority for facing change, but held also starts movement
    const dir = getDirectionInput();
    if (dir) {
      tryStep(dir);
    }
  }
}

/** Get the player's interpolated pixel X position */
export function getPlayerPixelX(): number {
  if (!moving) return gameState.player.x * TILE_SIZE;
  const t = moveProgress / STEP_FRAMES;
  return sourceX * TILE_SIZE + (targetX - sourceX) * TILE_SIZE * t;
}

/** Get the player's interpolated pixel Y position */
export function getPlayerPixelY(): number {
  if (!moving) return gameState.player.y * TILE_SIZE;
  const t = moveProgress / STEP_FRAMES;
  return sourceY * TILE_SIZE + (targetY - sourceY) * TILE_SIZE * t;
}

/** Get the current step count (for alternating walk animation) */
export function getStepCount(): number {
  return stepCount;
}

/** Get the current movement progress (0..STEP_FRAMES-1), or -1 if idle */
export function getMoveProgress(): number {
  return moving ? moveProgress : -1;
}

export function isPlayerMoving(): boolean {
  return moving;
}

export { STEP_FRAMES };
