// ── NPC Autonomy ──
// Handles NPC wandering behavior: random steps, facing changes, leash range

import type { Direction, NpcState } from '../../types/index.js';
import { getNpcs, startNpcStep, updateNpcMovement } from './npc-engine.js';
import { canMoveTo } from '../map/collision.js';

const DIRECTIONS: Direction[] = ['up', 'down', 'left', 'right'];

// Wander cooldown range in ticks (60 ticks = 1 second)
const MIN_COOLDOWN = 180; // 3 seconds
const MAX_COOLDOWN = 300; // 5 seconds
const LEASH_RANGE = 3;   // Max tiles from home position

/** Get a random direction */
function randomDirection(): Direction {
  return DIRECTIONS[Math.floor(Math.random() * 4)];
}

/** Get a random cooldown value */
function randomCooldown(): number {
  return MIN_COOLDOWN + Math.floor(Math.random() * (MAX_COOLDOWN - MIN_COOLDOWN));
}

/** Check if a position is within leash range of home */
function withinLeash(npc: NpcState, x: number, y: number): boolean {
  const dx = Math.abs(x - npc.homeTileX);
  const dy = Math.abs(y - npc.homeTileY);
  return dx <= LEASH_RANGE && dy <= LEASH_RANGE;
}

/** Try to make an NPC take a random step */
function tryWanderStep(npc: NpcState): void {
  const dir = randomDirection();

  let nx = npc.tileX;
  let ny = npc.tileY;

  if (dir === 'up') ny -= 1;
  else if (dir === 'down') ny += 1;
  else if (dir === 'left') nx -= 1;
  else if (dir === 'right') nx += 1;

  // Check: passable, not occupied, within leash
  if (canMoveTo(nx, ny, npc.id) && withinLeash(npc, nx, ny)) {
    startNpcStep(npc, dir);
  } else {
    // Just face the direction instead of moving
    npc.facing = dir;
  }
}

/** Update all NPC autonomy (call each tick) */
export function updateNpcAutonomy(): void {
  // First update movement animations for all NPCs
  updateNpcMovement();

  // Then handle wander decisions
  for (const npc of getNpcs()) {
    if (npc.isMoving) continue;

    npc.wanderCooldown--;

    if (npc.wanderCooldown <= 0) {
      if (npc.wanderPattern === 'stationary') {
        // Stationary NPCs just change facing
        npc.facing = randomDirection();
      } else if (npc.wanderPattern === 'local') {
        tryWanderStep(npc);
      }

      npc.wanderCooldown = randomCooldown();
    }
  }
}
