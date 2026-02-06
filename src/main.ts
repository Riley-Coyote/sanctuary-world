// ── Entry Point ──

import { initRenderer, getContext, clear } from './core/renderer.js';
import { initInput, endFrame } from './core/input.js';
import { setUpdate, setRender, startLoop } from './core/game-loop.js';
import { gameState } from './core/state.js';
import { loadMap, updateCameraPixel, renderMap } from './systems/map/map-engine.js';
import { tickTileAnimation, registerRoofColor } from './systems/map/tileset.js';
import { updateMovement, getPlayerPixelX, getPlayerPixelY, initPlayerOccupant } from './systems/player/movement.js';
import { renderPlayer } from './systems/player/animations.js';
import { updateInteractions } from './systems/player/interactions.js';
import { loadNpcs } from './systems/npc/npc-engine.js';
import { updateNpcAutonomy } from './systems/npc/npc-autonomy.js';
import { renderNpcs } from './systems/npc/npc-renderer.js';
import { updateDialogue, renderDialogue } from './systems/dialogue/dialogue-manager.js';
import sanctuaryVillageData from './data/maps/sanctuary-village.json';
import residentsData from './data/residents.json';
import type { MapData, ResidentData } from './types/index.js';

const TILE_SIZE = 16;

// Building roof positions → NPC accent color
// Each building: roof row is 1 row above the wall/door row
const BUILDING_ROOFS: Array<{ roofY: number; positions: [number, number, number]; npcId: string }> = [
  { roofY: 3, positions: [13, 14, 15], npcId: 'opus-3' },
  { roofY: 6, positions: [5, 6, 7], npcId: 'sonnet-35' },
  { roofY: 6, positions: [21, 22, 23], npcId: 'gpt-4o' },
  { roofY: 12, positions: [8, 9, 10], npcId: 'claude-2' },
  { roofY: 12, positions: [18, 19, 20], npcId: 'gemini' },
];

function init(): void {
  initRenderer();
  initInput();

  // Load the sanctuary village map
  const mapData = sanctuaryVillageData as MapData;
  loadMap(mapData);
  gameState.currentMapId = mapData.id;

  // Register roof colors from resident data
  const residents = residentsData as ResidentData[];
  for (const building of BUILDING_ROOFS) {
    const resident = residents.find((r) => r.id === building.npcId);
    if (resident) {
      for (const x of building.positions) {
        registerRoofColor(x, building.roofY, resident.color);
      }
    }
  }

  // Place player on the main crossroad
  gameState.player.x = 4;
  gameState.player.y = 9;

  // Load NPC residents and register all occupants
  loadNpcs(residents);
  initPlayerOccupant();

  setUpdate((_dt: number) => {
    // Tick tile animations (water waves, etc.)
    tickTileAnimation();

    if (gameState.currentScene === 'overworld') {
      // Overworld: NPCs wander, player moves, check interactions
      updateNpcAutonomy();
      updateMovement();
      updateInteractions();
    } else if (gameState.currentScene === 'dialogue') {
      // Dialogue: typewriter text, A/B input handling
      updateDialogue();
    }

    // Camera always follows player
    const px = getPlayerPixelX() + TILE_SIZE / 2;
    const py = getPlayerPixelY() + TILE_SIZE / 2;
    updateCameraPixel(px, py);

    endFrame();
  });

  setRender(() => {
    const ctx = getContext();
    clear();

    // World layers always render
    renderMap(ctx);
    renderNpcs(ctx);
    renderPlayer(ctx);

    // Dialogue overlay
    if (gameState.currentScene === 'dialogue') {
      renderDialogue(ctx);
    }
  });

  startLoop();
}

init();
