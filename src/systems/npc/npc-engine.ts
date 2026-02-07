// ── NPC Engine ──
// Loads resident data, manages NPC runtime state, registers collision

import type { ResidentData, NpcState, Direction, AutonomyGoal } from '../../types/index.js';
import { registerOccupant, updateOccupant } from '../map/collision.js';

const STEP_FRAMES = 16; // Slightly slower than player (player=12)

let npcs: NpcState[] = [];

/** Initialize NPCs from resident data */
export function loadNpcs(residents: ResidentData[]): void {
  npcs = residents.map((r) => ({
    id: r.id,
    name: r.name,
    color: r.color,
    tileX: r.tileX,
    tileY: r.tileY,
    homeTileX: r.tileX,
    homeTileY: r.tileY,
    facing: r.facing,
    isMoving: false,
    moveProgress: 0,
    sourceTileX: r.tileX,
    sourceTileY: r.tileY,
    targetTileX: r.tileX,
    targetTileY: r.tileY,
    wanderPattern: r.wanderPattern,
    wanderCooldown: 180 + Math.floor(Math.random() * 120), // stagger initial cooldowns
    stepCount: 0,
    currentGoal: { type: 'idle' } as AutonomyGoal,
    goalCooldown: 1800 + Math.floor(Math.random() * 1800), // 30-60s staggered
    inConversation: false,
    conversationPartner: null,
  }));

  // Register all NPCs as collision occupants
  for (const npc of npcs) {
    registerOccupant(npc.id, npc.tileX, npc.tileY);
  }
}

/** Get all NPC states (for rendering and autonomy) */
export function getNpcs(): NpcState[] {
  return npcs;
}

/** Clear all NPCs (used when entering interiors) */
export function clearNpcs(): void {
  npcs = [];
}

/** Start an NPC moving toward a target tile */
export function startNpcStep(npc: NpcState, dir: Direction): void {
  let nx = npc.tileX;
  let ny = npc.tileY;

  if (dir === 'up') ny -= 1;
  else if (dir === 'down') ny += 1;
  else if (dir === 'left') nx -= 1;
  else if (dir === 'right') nx += 1;

  npc.facing = dir;
  npc.sourceTileX = npc.tileX;
  npc.sourceTileY = npc.tileY;
  npc.targetTileX = nx;
  npc.targetTileY = ny;
  npc.moveProgress = 0;
  npc.isMoving = true;
  npc.stepCount++;
}

/** Update all NPC movement animations (call each tick) */
export function updateNpcMovement(): void {
  for (const npc of npcs) {
    if (!npc.isMoving) continue;

    npc.moveProgress++;

    if (npc.moveProgress >= STEP_FRAMES) {
      // Step complete
      npc.tileX = npc.targetTileX;
      npc.tileY = npc.targetTileY;
      updateOccupant(npc.id, npc.tileX, npc.tileY);
      npc.isMoving = false;
    }
  }
}

/** Get NPC interpolated pixel X */
export function getNpcPixelX(npc: NpcState): number {
  if (!npc.isMoving) return npc.tileX * 16;
  const t = npc.moveProgress / STEP_FRAMES;
  return npc.sourceTileX * 16 + (npc.targetTileX - npc.sourceTileX) * 16 * t;
}

/** Get NPC interpolated pixel Y */
export function getNpcPixelY(npc: NpcState): number {
  if (!npc.isMoving) return npc.tileY * 16;
  const t = npc.moveProgress / STEP_FRAMES;
  return npc.sourceTileY * 16 + (npc.targetTileY - npc.sourceTileY) * 16 * t;
}

/** Find an NPC at a specific tile position (checks both current and target tiles for moving NPCs) */
export function getNpcAtTile(x: number, y: number): NpcState | null {
  for (const npc of npcs) {
    if (npc.isMoving) {
      // While moving, match against both source and target tiles
      if ((npc.tileX === x && npc.tileY === y) ||
          (npc.targetTileX === x && npc.targetTileY === y)) return npc;
    } else {
      if (npc.tileX === x && npc.tileY === y) return npc;
    }
  }
  return null;
}

/** Stop an NPC's movement immediately, snapping to the nearest tile */
export function stopNpcMovement(npc: NpcState): void {
  if (!npc.isMoving) return;
  // Snap to whichever tile they're closer to
  if (npc.moveProgress >= STEP_FRAMES / 2) {
    npc.tileX = npc.targetTileX;
    npc.tileY = npc.targetTileY;
  } else {
    npc.tileX = npc.sourceTileX;
    npc.tileY = npc.sourceTileY;
  }
  updateOccupant(npc.id, npc.tileX, npc.tileY);
  npc.isMoving = false;
}

export { STEP_FRAMES as NPC_STEP_FRAMES };
