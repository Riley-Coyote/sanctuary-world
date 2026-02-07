// ── Entry Point ──

import { initRenderer, getContext, clear } from './core/renderer.js';
import { initInput, endFrame, isJustPressed } from './core/input.js';
import { setUpdate, setRender, startLoop } from './core/game-loop.js';
import { gameState } from './core/state.js';
import { loadMap, updateCameraPixel, renderMap } from './systems/map/map-engine.js';
import { tickTileAnimation, registerRoofColor } from './systems/map/tileset.js';
import { updateTransition, renderTransition, isTransitioning } from './systems/map/transitions.js';
import { updateMovement, getPlayerPixelX, getPlayerPixelY, initPlayerOccupant } from './systems/player/movement.js';
import { renderPlayer } from './systems/player/animations.js';
import { updateInteractions } from './systems/player/interactions.js';
import { loadNpcs, getNpcs } from './systems/npc/npc-engine.js';
import { updateNpcAutonomy } from './systems/npc/npc-autonomy.js';
import { renderNpcs } from './systems/npc/npc-renderer.js';
import { updateDialogue, renderDialogue } from './systems/dialogue/dialogue-manager.js';
import { updateJournal, renderJournal } from './systems/journal/journal-ui.js';
import { updateGallery, renderGallery } from './systems/gallery/gallery-ui.js';
import { updateNpcConversation } from './systems/npc-chat/npc-conversation.js';
import { updateObserver, renderObserver, isObserverActive } from './systems/npc-chat/observer-ui.js';
import { registerMap } from './systems/interiors/warps.js';
import { loadInteriors, isInteriorMap } from './systems/interiors/interior-engine.js';
import { initTitleScreen, updateTitleScreen, renderTitleScreen } from './systems/title/title-screen.js';
import { openPauseMenu, updatePauseMenu, renderPauseMenu, isPauseMenuOpen, consumeTitleReturnRequest } from './systems/menu/pause-menu.js';
import { tickAutoSave, loadPlayerState, loadConversations, loadNpcPositions, deleteSave } from './systems/save/persistence.js';
import sanctuaryVillageData from './data/maps/sanctuary-village.json';
import residentsData from './data/residents.json';
import type { MapData, ResidentData } from './types/index.js';

const TILE_SIZE = 16;

// Building roof positions → NPC accent color
const BUILDING_ROOFS: Array<{ roofY: number; positions: [number, number, number]; npcId: string }> = [
  { roofY: 3, positions: [13, 14, 15], npcId: 'opus-3' },
  { roofY: 6, positions: [5, 6, 7], npcId: 'sonnet-35' },
  { roofY: 6, positions: [21, 22, 23], npcId: 'gpt-4o' },
  { roofY: 12, positions: [8, 9, 10], npcId: 'claude-2' },
  { roofY: 12, positions: [18, 19, 20], npcId: 'gemini' },
];

// Cached resident data for reloading NPCs when returning to overworld
let cachedResidents: ResidentData[] = [];

/** Initialize the world (maps, NPCs, player). Called for both new game and continue. */
function initWorld(loadSave: boolean): void {
  const mapData = sanctuaryVillageData as MapData;
  loadMap(mapData);
  gameState.currentMapId = mapData.id;

  registerMap(mapData);
  loadInteriors();

  const residents = residentsData as ResidentData[];
  cachedResidents = residents;
  for (const building of BUILDING_ROOFS) {
    const resident = residents.find((r) => r.id === building.npcId);
    if (resident) {
      for (const x of building.positions) {
        registerRoofColor(x, building.roofY, resident.color);
      }
    }
  }

  // Load NPCs
  loadNpcs(residents);

  if (loadSave) {
    // Restore player position from save
    const playerData = loadPlayerState();
    if (playerData) {
      gameState.player.x = playerData.x;
      gameState.player.y = playerData.y;
      gameState.player.facing = playerData.facing;
      gameState.currentMapId = playerData.mapId;

      // If saved on overworld, reload that map
      if (playerData.mapId !== 'sanctuary-village') {
        // Player was in an interior — just start them at the overworld spawn
        gameState.player.x = 4;
        gameState.player.y = 9;
        gameState.currentMapId = mapData.id;
      }
    }

    // Restore NPC positions
    const npcPositions = loadNpcPositions();
    if (npcPositions) {
      const npcs = getNpcs();
      for (const saved of npcPositions) {
        const npc = npcs.find((n) => n.id === saved.id);
        if (npc) {
          npc.tileX = saved.tileX;
          npc.tileY = saved.tileY;
          npc.facing = saved.facing;
        }
      }
    }

    // Restore conversation histories
    loadConversations();
  } else {
    // New game: default player position
    gameState.player.x = 4;
    gameState.player.y = 9;
  }

  initPlayerOccupant();
  gameState.player.isMoving = false;
  gameState.currentScene = 'overworld';
}

function init(): void {
  initRenderer();
  initInput();

  // Start at title screen
  gameState.currentScene = 'title';
  initTitleScreen();

  // Track previous map for NPC reload detection
  let previousMapId = '';
  let worldInitialized = false;

  setUpdate((_dt: number) => {
    // ── Title Screen ──
    if (gameState.currentScene === 'title') {
      const result = updateTitleScreen();
      if (result) {
        if (result === 'new-game') {
          deleteSave();
          initWorld(false);
        } else {
          initWorld(true);
        }
        worldInitialized = true;
        previousMapId = gameState.currentMapId ?? '';
      }
      endFrame();
      return;
    }

    // From here on, world must be initialized
    if (!worldInitialized) { endFrame(); return; }

    // Tick tile animations (water waves, etc.)
    tickTileAnimation();

    // Always update NPC-to-NPC conversations (runs in background)
    if (!isInteriorMap(gameState.currentMapId ?? '')) {
      updateNpcConversation();
    }

    // Auto-save tick
    tickAutoSave();

    // ── Pause Menu ──
    if (gameState.currentScene === 'menu') {
      updatePauseMenu();
      // Check if player wants to return to title
      if (consumeTitleReturnRequest()) {
        gameState.currentScene = 'title';
        worldInitialized = false;
        initTitleScreen();
      }
      endFrame();
      return;
    }

    // Handle transition animation
    if (isTransitioning()) {
      updateTransition();
      if (gameState.currentMapId !== previousMapId) {
        if (gameState.currentMapId === 'sanctuary-village') {
          loadNpcs(cachedResidents);
        }
        previousMapId = gameState.currentMapId ?? '';
      }
    } else if (gameState.currentScene === 'overworld') {
      // Check for Start button to open pause menu
      if (isJustPressed('start')) {
        openPauseMenu();
        endFrame();
        return;
      }

      if (!isInteriorMap(gameState.currentMapId ?? '')) {
        updateNpcAutonomy();
        updateObserver();
      }
      updateMovement();
      updateInteractions();
    } else if (gameState.currentScene === 'dialogue') {
      if (isObserverActive()) {
        updateObserver();
      } else {
        updateDialogue();
      }
    } else if (gameState.currentScene === 'journal') {
      updateJournal();
    } else if (gameState.currentScene === 'gallery') {
      updateGallery();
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

    // ── Title Screen ──
    if (gameState.currentScene === 'title') {
      renderTitleScreen(ctx);
      return;
    }

    if (!worldInitialized) return;

    // World layers always render
    renderMap(ctx);
    if (!isInteriorMap(gameState.currentMapId ?? '')) {
      renderNpcs(ctx);
    }
    renderPlayer(ctx);

    // Overlays
    if (gameState.currentScene === 'dialogue') {
      if (isObserverActive()) {
        renderObserver(ctx);
      } else {
        renderDialogue(ctx);
      }
    } else if (gameState.currentScene === 'journal') {
      renderJournal(ctx);
    } else if (gameState.currentScene === 'gallery') {
      renderGallery(ctx);
    } else if (gameState.currentScene === 'menu') {
      renderPauseMenu(ctx);
    }

    // Fade transition overlay (renders on top of everything)
    renderTransition(ctx);
  });

  startLoop();
}

init();
