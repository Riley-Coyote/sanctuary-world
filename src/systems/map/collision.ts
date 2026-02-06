// ── Grid-based Collision Detection ──

import type { MapData } from '../../types/index.js';

let collisionData: number[] = [];
let mapWidth = 0;
let mapHeight = 0;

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

/** Check if a tile coordinate is passable */
export function isPassable(x: number, y: number): boolean {
  // Out-of-bounds is impassable
  if (x < 0 || y < 0 || x >= mapWidth || y >= mapHeight) return false;
  return collisionData[y * mapWidth + x] === 0;
}
