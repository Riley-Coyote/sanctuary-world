// ── Grid-based Collision Detection ──
// Handles static map collision + dynamic occupant tracking (player, NPCs)

import type { MapData } from '../../types/index.js';

let collisionData: number[] = [];
let mapWidth = 0;
let mapHeight = 0;

// Dynamic occupant positions (player + NPCs)
const occupants = new Map<string, { x: number; y: number }>();

/** Load collision data from the map's collision layer */
export function loadCollision(map: MapData): void {
  const collisionLayer = map.layers.find((l) => l.name === 'collision');
  if (collisionLayer) {
    collisionData = collisionLayer.data;
  } else {
    collisionData = new Array(map.width * map.height).fill(0);
  }
  mapWidth = map.width;
  mapHeight = map.height;
}

/** Check if a tile coordinate is passable (static map collision only) */
export function isPassable(x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= mapWidth || y >= mapHeight) return false;
  return collisionData[y * mapWidth + x] === 0;
}

/** Register a dynamic occupant at a tile position */
export function registerOccupant(id: string, x: number, y: number): void {
  occupants.set(id, { x, y });
}

/** Update an occupant's position */
export function updateOccupant(id: string, x: number, y: number): void {
  occupants.set(id, { x, y });
}

/** Check if a tile is occupied by any dynamic occupant (excluding one by ID) */
export function isTileOccupied(x: number, y: number, excludeId?: string): boolean {
  for (const [id, pos] of occupants) {
    if (id === excludeId) continue;
    if (pos.x === x && pos.y === y) return true;
  }
  return false;
}

/** Combined check: tile is passable AND not occupied */
export function canMoveTo(x: number, y: number, excludeId?: string): boolean {
  return isPassable(x, y) && !isTileOccupied(x, y, excludeId);
}
