// ── Warp Point System ──
// Handles door entry/exit transitions between maps
// Two trigger types: 'action' (A-button on door) and 'step' (walk onto mat)

import { gameState } from '../../core/state.js';
import { loadMap, updateCameraPixel } from '../map/map-engine.js';
import { registerOccupant } from '../map/collision.js';
import { startTransition, isTransitioning } from '../map/transitions.js';
import { clearNpcs } from '../npc/npc-engine.js';
import type { MapData, WarpPoint } from '../../types/index.js';

const TILE_SIZE = 16;

// Map registry — all loaded maps keyed by ID
const mapRegistry = new Map<string, MapData>();

/** Register a map so warps can reference it */
export function registerMap(map: MapData): void {
  mapRegistry.set(map.id, map);
}

/** Get a registered map by ID */
export function getRegisteredMap(id: string): MapData | undefined {
  return mapRegistry.get(id);
}

/** Find an action-triggered warp at the given tile (for A-button on door) */
export function findActionWarp(x: number, y: number): WarpPoint | null {
  const mapId = gameState.currentMapId;
  if (!mapId) return null;

  const map = mapRegistry.get(mapId);
  if (!map) return null;

  for (const warp of map.warps) {
    if (warp.x === x && warp.y === y && (warp.trigger === 'action' || !warp.trigger)) {
      return warp;
    }
  }
  return null;
}

/** Find a step-triggered warp at the given tile (for walking onto a mat) */
export function findStepWarp(x: number, y: number): WarpPoint | null {
  const mapId = gameState.currentMapId;
  if (!mapId) return null;

  const map = mapRegistry.get(mapId);
  if (!map) return null;

  for (const warp of map.warps) {
    if (warp.x === x && warp.y === y && warp.trigger === 'step') {
      return warp;
    }
  }
  return null;
}

/** Execute a warp: fade out → switch map → fade in */
export function executeWarp(warp: WarpPoint): void {
  if (isTransitioning()) return;

  gameState.currentScene = 'transition';

  startTransition(
    // Midpoint: switch to target map
    () => {
      const targetMap = mapRegistry.get(warp.targetMapId);
      if (!targetMap) {
        console.error(`Warp target map not found: ${warp.targetMapId}`);
        gameState.currentScene = 'overworld';
        return;
      }

      // Clear NPCs from current map (if going to interior)
      // They'll be reloaded when returning to overworld
      clearNpcs();

      // Load the new map
      loadMap(targetMap);
      gameState.currentMapId = targetMap.id;

      // Place player
      gameState.player.x = warp.targetX;
      gameState.player.y = warp.targetY;
      gameState.player.isMoving = false;
      if (warp.direction) {
        gameState.player.facing = warp.direction;
      }

      // Register player occupant in new map
      registerOccupant('player', warp.targetX, warp.targetY);

      // Snap camera immediately
      const px = warp.targetX * TILE_SIZE + TILE_SIZE / 2;
      const py = warp.targetY * TILE_SIZE + TILE_SIZE / 2;
      updateCameraPixel(px, py);
    },
    // Complete: return to overworld scene
    () => {
      gameState.currentScene = 'overworld';
    },
  );
}
