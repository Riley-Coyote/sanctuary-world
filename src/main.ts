// ── Entry Point ──

import { initRenderer, getContext, clear } from './core/renderer.js';
import { initInput, endFrame } from './core/input.js';
import { setUpdate, setRender, startLoop } from './core/game-loop.js';
import { gameState } from './core/state.js';
import { loadMap, updateCameraPixel, renderMap } from './systems/map/map-engine.js';
import { updateMovement, getPlayerPixelX, getPlayerPixelY, initPlayerOccupant } from './systems/player/movement.js';
import { renderPlayer } from './systems/player/animations.js';
import { loadNpcs } from './systems/npc/npc-engine.js';
import { updateNpcAutonomy } from './systems/npc/npc-autonomy.js';
import { renderNpcs } from './systems/npc/npc-renderer.js';
import sanctuaryVillageData from './data/maps/sanctuary-village.json';
import residentsData from './data/residents.json';
import type { MapData, ResidentData } from './types/index.js';

const TILE_SIZE = 16;

function init(): void {
  initRenderer();
  initInput();

  // Load the sanctuary village map
  const mapData = sanctuaryVillageData as MapData;
  loadMap(mapData);
  gameState.currentMapId = mapData.id;

  // Place player on the main crossroad
  gameState.player.x = 4;
  gameState.player.y = 9;

  // Load NPC residents and register all occupants
  loadNpcs(residentsData as ResidentData[]);
  initPlayerOccupant();

  setUpdate((_dt: number) => {
    // Update NPC wandering & movement first
    updateNpcAutonomy();

    // Then update player movement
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

    // Render NPC sprites
    renderNpcs(ctx);

    // Render player sprite on top
    renderPlayer(ctx);
  });

  startLoop();
}

init();
