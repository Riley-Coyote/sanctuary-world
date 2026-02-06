// ── Entry Point ──

import { initRenderer, getContext, clear, NATIVE_WIDTH, NATIVE_HEIGHT } from './core/renderer.js';
import { initInput, isJustPressed, endFrame } from './core/input.js';
import { setUpdate, setRender, startLoop } from './core/game-loop.js';
import { gameState } from './core/state.js';

const TILE_SIZE = 16;
const GBA_GREEN = '#88c070';

function init(): void {
  initRenderer();
  initInput();

  setUpdate((_dt: number) => {
    // Grid-locked movement: one tile per keypress
    if (!gameState.player.isMoving) {
      if (isJustPressed('up')) {
        gameState.player.y = Math.max(0, gameState.player.y - 1);
        gameState.player.facing = 'up';
      } else if (isJustPressed('down')) {
        gameState.player.y = Math.min(
          Math.floor(NATIVE_HEIGHT / TILE_SIZE) - 1,
          gameState.player.y + 1
        );
        gameState.player.facing = 'down';
      } else if (isJustPressed('left')) {
        gameState.player.x = Math.max(0, gameState.player.x - 1);
        gameState.player.facing = 'left';
      } else if (isJustPressed('right')) {
        gameState.player.x = Math.min(
          Math.floor(NATIVE_WIDTH / TILE_SIZE) - 1,
          gameState.player.x + 1
        );
        gameState.player.facing = 'right';
      }
    }

    endFrame();
  });

  setRender(() => {
    const ctx = getContext();
    clear();

    // GBA grass green background
    ctx.fillStyle = GBA_GREEN;
    ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

    // Red square — player placeholder
    ctx.fillStyle = '#e03030';
    ctx.fillRect(
      gameState.player.x * TILE_SIZE,
      gameState.player.y * TILE_SIZE,
      TILE_SIZE,
      TILE_SIZE
    );
  });

  startLoop();
}

init();
