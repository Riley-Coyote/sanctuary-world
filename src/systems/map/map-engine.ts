// ── Map Engine ──
// Loads MapData, renders tile layers, camera follows player

import type { MapData, TileLayer } from '../../types/index.js';
import { NATIVE_WIDTH, NATIVE_HEIGHT } from '../../core/renderer.js';
import { drawTile, TILE_SIZE } from './tileset.js';
import { loadCollision } from './collision.js';

const VIEWPORT_TILES_X = Math.floor(NATIVE_WIDTH / TILE_SIZE);   // 15
const VIEWPORT_TILES_Y = Math.floor(NATIVE_HEIGHT / TILE_SIZE);  // 10

let currentMap: MapData | null = null;

// Camera position in pixels (top-left corner of viewport)
let cameraX = 0;
let cameraY = 0;

/** Load a map and initialize its collision data */
export function loadMap(map: MapData): void {
  currentMap = map;
  loadCollision(map);
}

/** Update camera to follow a target tile position, clamped to map edges */
export function updateCamera(targetTileX: number, targetTileY: number): void {
  updateCameraPixel(
    targetTileX * TILE_SIZE + TILE_SIZE / 2,
    targetTileY * TILE_SIZE + TILE_SIZE / 2
  );
}

/** Update camera to follow a pixel position (center of target), clamped to map edges */
export function updateCameraPixel(centerX: number, centerY: number): void {
  if (!currentMap) return;

  cameraX = centerX - NATIVE_WIDTH / 2;
  cameraY = centerY - NATIVE_HEIGHT / 2;

  // Clamp to map boundaries
  const maxCameraX = currentMap.width * TILE_SIZE - NATIVE_WIDTH;
  const maxCameraY = currentMap.height * TILE_SIZE - NATIVE_HEIGHT;

  cameraX = Math.max(0, Math.min(cameraX, maxCameraX));
  cameraY = Math.max(0, Math.min(cameraY, maxCameraY));
}

/** Render all visible tile layers */
export function renderMap(ctx: CanvasRenderingContext2D): void {
  if (!currentMap) return;

  // Floor camera to integers to prevent sub-pixel flicker
  const camX = Math.floor(cameraX);
  const camY = Math.floor(cameraY);

  // Calculate which tiles are visible
  const startTileX = Math.floor(camX / TILE_SIZE);
  const startTileY = Math.floor(camY / TILE_SIZE);
  const endTileX = Math.min(startTileX + VIEWPORT_TILES_X + 2, currentMap.width);
  const endTileY = Math.min(startTileY + VIEWPORT_TILES_Y + 2, currentMap.height);

  // Pixel offset for sub-tile camera positioning
  const offsetX = -(camX % TILE_SIZE);
  const offsetY = -(camY % TILE_SIZE);

  // Render each visible layer (skip collision layer)
  for (const layer of currentMap.layers) {
    if (layer.name === 'collision') continue;
    renderLayer(ctx, layer, startTileX, startTileY, endTileX, endTileY, offsetX, offsetY);
  }
}

function renderLayer(
  ctx: CanvasRenderingContext2D,
  layer: TileLayer,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  offsetX: number,
  offsetY: number
): void {
  if (!currentMap) return;

  for (let y = startY; y < endY; y++) {
    for (let x = startX; x < endX; x++) {
      const tileIndex = layer.data[y * currentMap.width + x];
      if (tileIndex < 0) continue; // -1 = empty/transparent tile

      const screenX = (x - startX) * TILE_SIZE + offsetX;
      const screenY = (y - startY) * TILE_SIZE + offsetY;

      // Draw tile with world coordinates for position-seeded variants
      drawTile(ctx, tileIndex, screenX, screenY, x, y);
    }
  }
}

/** Get the current camera position (floored for rendering) */
export function getCameraX(): number {
  return Math.floor(cameraX);
}

export function getCameraY(): number {
  return Math.floor(cameraY);
}

export function getCurrentMap(): MapData | null {
  return currentMap;
}
