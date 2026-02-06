// ── Entry Point ──

import { initRenderer, getContext, clear } from './core/renderer.js';
import { initInput, isJustPressed, endFrame } from './core/input.js';
import { setUpdate, setRender, startLoop } from './core/game-loop.js';
import { gameState } from './core/state.js';
import { loadMap, updateCamera, renderMap, getCameraX, getCameraY } from './systems/map/map-engine.js';
import { isPassable } from './systems/map/collision.js';
import testTownData from './data/maps/test-town.json';
import type { MapData } from './types/index.js';

const TILE_SIZE = 16;

function init(): void {
  initRenderer();
  initInput();

  // Load the test map
  const mapData = testTownData as MapData;
  loadMap(mapData);
  gameState.currentMapId = mapData.id;

  // Place player on the main path
  gameState.player.x = 4;
  gameState.player.y = 8;

  setUpdate((_dt: number) => {
    // Grid-locked movement: one tile per keypress, with collision
    if (!gameState.player.isMoving) {
      let newX = gameState.player.x;
      let newY = gameState.player.y;

      if (isJustPressed('up')) {
        newY -= 1;
        gameState.player.facing = 'up';
      } else if (isJustPressed('down')) {
        newY += 1;
        gameState.player.facing = 'down';
      } else if (isJustPressed('left')) {
        newX -= 1;
        gameState.player.facing = 'left';
      } else if (isJustPressed('right')) {
        newX += 1;
        gameState.player.facing = 'right';
      }

      // Only move if the target tile is passable
      if ((newX !== gameState.player.x || newY !== gameState.player.y) && isPassable(newX, newY)) {
        gameState.player.x = newX;
        gameState.player.y = newY;
      }
    }

    // Update camera to follow the player
    updateCamera(gameState.player.x, gameState.player.y);

    endFrame();
  });

  setRender(() => {
    const ctx = getContext();
    clear();

    // Render map layers
    renderMap(ctx);

    // Red square — player placeholder, positioned relative to camera
    const camX = getCameraX();
    const camY = getCameraY();
    ctx.fillStyle = '#e03030';
    ctx.fillRect(
      gameState.player.x * TILE_SIZE - camX,
      gameState.player.y * TILE_SIZE - camY,
      TILE_SIZE,
      TILE_SIZE
    );
  });

  startLoop();
}

init();
