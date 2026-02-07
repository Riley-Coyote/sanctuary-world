// ── NPC Autonomy ──
// Handles NPC wandering, scheduled goals (visit, reflect, return home),
// simple pathfinding toward targets, and adjacency-triggered conversations

import type { Direction, NpcState, AutonomyGoal } from '../../types/index.js';
import { getNpcs, startNpcStep, updateNpcMovement } from './npc-engine.js';
import { canMoveTo, isPassable } from '../map/collision.js';
import { isNpcOnline } from '../llm/llm-router.js';
import { startNpcConversation, isConversationActive } from '../npc-chat/npc-conversation.js';

const DIRECTIONS: Direction[] = ['up', 'down', 'left', 'right'];

// Wander cooldown range in ticks (60 ticks = 1 second)
const MIN_COOLDOWN = 180; // 3 seconds
const MAX_COOLDOWN = 300; // 5 seconds
const LEASH_RANGE = 3;   // Max tiles from home position (idle mode)

// Goal timing
const MIN_GOAL_COOLDOWN = 1800; // 30 seconds
const MAX_GOAL_COOLDOWN = 3600; // 60 seconds
const PATHFIND_STEP_COOLDOWN = 20; // ticks between pathfind steps

// Pond tiles (for reflection goal) — near tile 12,10 area
const POND_SPOTS = [
  { x: 10, y: 10 }, { x: 10, y: 11 }, { x: 14, y: 10 }, { x: 14, y: 11 },
];

/** Get a random direction */
function randomDirection(): Direction {
  return DIRECTIONS[Math.floor(Math.random() * 4)];
}

/** Get a random cooldown value */
function randomCooldown(): number {
  return MIN_COOLDOWN + Math.floor(Math.random() * (MAX_COOLDOWN - MIN_COOLDOWN));
}

/** Get a random goal cooldown */
function randomGoalCooldown(): number {
  return MIN_GOAL_COOLDOWN + Math.floor(Math.random() * (MAX_GOAL_COOLDOWN - MIN_GOAL_COOLDOWN));
}

/** Check if a position is within leash range of home */
function withinLeash(npc: NpcState, x: number, y: number): boolean {
  const dx = Math.abs(x - npc.homeTileX);
  const dy = Math.abs(y - npc.homeTileY);
  return dx <= LEASH_RANGE && dy <= LEASH_RANGE;
}

/** Manhattan distance */
function manhattan(ax: number, ay: number, bx: number, by: number): number {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

/** Check if two NPCs are adjacent (within 1 tile) */
function areAdjacent(a: NpcState, b: NpcState): boolean {
  return manhattan(a.tileX, a.tileY, b.tileX, b.tileY) === 1;
}

/** Face an NPC toward a target tile */
function faceToward(npc: NpcState, tx: number, ty: number): void {
  const dx = tx - npc.tileX;
  const dy = ty - npc.tileY;
  if (Math.abs(dx) > Math.abs(dy)) {
    npc.facing = dx > 0 ? 'right' : 'left';
  } else {
    npc.facing = dy > 0 ? 'down' : 'up';
  }
}

/** Try a single pathfinding step toward target. Returns true if moved or arrived. */
function stepToward(npc: NpcState, targetX: number, targetY: number): boolean {
  const dx = targetX - npc.tileX;
  const dy = targetY - npc.tileY;

  if (dx === 0 && dy === 0) return true; // Already there

  // Try primary direction first, then secondary
  const dirs: Direction[] = [];
  if (Math.abs(dx) >= Math.abs(dy)) {
    dirs.push(dx > 0 ? 'right' : 'left');
    if (dy !== 0) dirs.push(dy > 0 ? 'down' : 'up');
    // Add perpendicular as fallback
    if (dy === 0) {
      dirs.push('up', 'down');
    }
  } else {
    dirs.push(dy > 0 ? 'down' : 'up');
    if (dx !== 0) dirs.push(dx > 0 ? 'right' : 'left');
    if (dx === 0) {
      dirs.push('left', 'right');
    }
  }

  for (const dir of dirs) {
    let nx = npc.tileX;
    let ny = npc.tileY;
    if (dir === 'up') ny -= 1;
    else if (dir === 'down') ny += 1;
    else if (dir === 'left') nx -= 1;
    else if (dir === 'right') nx += 1;

    if (canMoveTo(nx, ny, npc.id)) {
      startNpcStep(npc, dir);
      return true;
    }
  }

  // All directions blocked — just face the target
  faceToward(npc, targetX, targetY);
  return false;
}

/** Try to make an NPC take a random step (idle wander) */
function tryWanderStep(npc: NpcState): void {
  const dir = randomDirection();
  let nx = npc.tileX;
  let ny = npc.tileY;

  if (dir === 'up') ny -= 1;
  else if (dir === 'down') ny += 1;
  else if (dir === 'left') nx -= 1;
  else if (dir === 'right') nx += 1;

  if (canMoveTo(nx, ny, npc.id) && withinLeash(npc, nx, ny)) {
    startNpcStep(npc, dir);
  } else {
    npc.facing = dir;
  }
}

/** Pick a new random goal for an NPC */
function pickNewGoal(npc: NpcState): AutonomyGoal {
  // Stationary NPCs don't get goals beyond idle
  if (npc.wanderPattern === 'stationary') return { type: 'idle' };

  const roll = Math.random();

  if (roll < 0.35) {
    // Visit another NPC
    const others = getNpcs().filter((n) => n.id !== npc.id && !n.inConversation);
    if (others.length > 0) {
      const target = others[Math.floor(Math.random() * others.length)];
      // Stand near the target's home, not on their exact tile
      const offsets = [
        { dx: 0, dy: 1 }, { dx: 0, dy: -1 },
        { dx: 1, dy: 0 }, { dx: -1, dy: 0 },
      ];
      const shuffled = offsets.sort(() => Math.random() - 0.5);
      for (const off of shuffled) {
        const tx = target.homeTileX + off.dx;
        const ty = target.homeTileY + off.dy;
        if (isPassable(tx, ty)) {
          return { type: 'visit', targetNpcId: target.id, targetX: tx, targetY: ty };
        }
      }
    }
  } else if (roll < 0.55) {
    // Reflect by the pond
    const spot = POND_SPOTS[Math.floor(Math.random() * POND_SPOTS.length)];
    if (isPassable(spot.x, spot.y)) {
      return { type: 'reflect', targetX: spot.x, targetY: spot.y };
    }
  } else if (roll < 0.7) {
    // Return home
    return { type: 'return-home' };
  }

  // Default: stay idle
  return { type: 'idle' };
}

/** Get the target position for a goal */
function getGoalTarget(npc: NpcState): { x: number; y: number } | null {
  const goal = npc.currentGoal;
  if (goal.type === 'visit') return { x: goal.targetX, y: goal.targetY };
  if (goal.type === 'reflect') return { x: goal.targetX, y: goal.targetY };
  if (goal.type === 'return-home') return { x: npc.homeTileX, y: npc.homeTileY };
  return null;
}

/** Check if NPC has reached its goal */
function hasReachedGoal(npc: NpcState): boolean {
  const target = getGoalTarget(npc);
  if (!target) return true;
  return manhattan(npc.tileX, npc.tileY, target.x, target.y) <= 1;
}

/** Check all NPC pairs for adjacency and start conversations */
function checkForConversations(): void {
  const npcs = getNpcs();

  for (let i = 0; i < npcs.length; i++) {
    for (let j = i + 1; j < npcs.length; j++) {
      const a = npcs[i];
      const b = npcs[j];

      // Skip if either is already in conversation, moving, or talking to player
      if (a.inConversation || b.inConversation) continue;
      if (a.isMoving || b.isMoving) continue;

      if (areAdjacent(a, b)) {
        // Both online → LLM conversation; otherwise static
        const bothOnline = isNpcOnline(a.id) && isNpcOnline(b.id);

        // ~40% chance to chat when adjacent (checked each time cooldown hits)
        if (Math.random() < 0.4) {
          // Face each other
          faceToward(a, b.tileX, b.tileY);
          faceToward(b, a.tileX, a.tileY);

          startNpcConversation(a, b, bothOnline);
        }
      }
    }
  }
}

/** Update all NPC autonomy (call each tick) */
export function updateNpcAutonomy(): void {
  // First update movement animations for all NPCs
  updateNpcMovement();

  const npcs = getNpcs();

  // Then handle wander decisions / goal pursuit
  for (const npc of npcs) {
    if (npc.isMoving) continue;

    // NPCs in conversation don't wander
    if (npc.inConversation) continue;

    // Goal countdown
    npc.goalCooldown--;
    if (npc.goalCooldown <= 0) {
      // Maybe pick a new goal
      npc.currentGoal = pickNewGoal(npc);
      npc.goalCooldown = randomGoalCooldown();
    }

    // Handle current goal
    const goal = npc.currentGoal;

    if (goal.type === 'idle') {
      // Normal idle wander behavior
      npc.wanderCooldown--;
      if (npc.wanderCooldown <= 0) {
        if (npc.wanderPattern === 'stationary') {
          npc.facing = randomDirection();
        } else {
          tryWanderStep(npc);
        }
        npc.wanderCooldown = randomCooldown();
      }
    } else {
      // Pursuing a goal — step toward target
      npc.wanderCooldown--;
      if (npc.wanderCooldown <= 0) {
        if (hasReachedGoal(npc)) {
          // Goal complete — return to idle
          npc.currentGoal = { type: 'idle' };
          npc.goalCooldown = randomGoalCooldown();
        } else {
          const target = getGoalTarget(npc);
          if (target) {
            stepToward(npc, target.x, target.y);
          }
        }
        npc.wanderCooldown = PATHFIND_STEP_COOLDOWN;
      }
    }
  }

  // Check for NPC-to-NPC conversations
  if (!isConversationActive()) {
    checkForConversations();
  }
}
