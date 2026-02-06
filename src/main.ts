// ── Entry Point ──

import { initRenderer, getContext, clear } from './core/renderer.js';
import { initInput, endFrame } from './core/input.js';
import { setUpdate, setRender, startLoop } from './core/game-loop.js';
import { gameState } from './core/state.js';
import { loadMap, updateCameraPixel, renderMap } from './systems/map/map-engine.js';
import { updateMovement, getPlayerPixelX, getPlayerPixelY } from './systems/player/movement.js';
import { renderPlayer } from './systems/player/animations.js';
import sanctuaryVillageData from './data/maps/sanctuary-village.json';
import type { MapData } from './types/index.js';

const TILE_SIZE = 16;

function init(): void {
  initRenderer();
  initInput();

  // Load the sanctuary village map
  const mapData = sanctuaryVillageData as MapData;
  loadMap(mapData);
  gameState.currentMapId = mapData.id;

  // Place player on the main path
  gameState.player.x = 4;
  gameState.player.y = 8;

  setUpdate((_dt: number) => {
    updateMovement();

    // Camera follows the player's interpolated pixel position (smooth during walk)
    const px = getPlayerPixelX() + TILE_SIZE / 2;
    const py = getPlayerPixelY() + TILE_SIZE / 2;
    updateCameraPixel(px, py);

    endFrame();
  });

  setRender(() => {
    const ctx = getContext();
    clear();

    // Render map layers
    renderMap(ctx);

    // Render player sprite on top of map
    renderPlayer(ctx);
  });

  startLoop();
}

init();
