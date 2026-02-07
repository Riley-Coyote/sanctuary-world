// ── Save/Load Persistence ──
// Saves game state to localStorage: player position, map, conversations, NPC states
// Auto-saves every 60 seconds, manual save via pause menu
// Loads on game start if save exists

import { gameState } from '../../core/state.js';
import { getNpcs } from '../npc/npc-engine.js';
import { getHistory, addMessage } from '../llm/conversation.js';
import type { ConversationMessage, Direction } from '../../types/index.js';

const SAVE_KEY = 'sanctuary-save';
const AUTO_SAVE_INTERVAL = 3600; // 60 seconds at 60fps

let autoSaveTimer = 0;

// ── Save Data Shape ──

interface NpcSaveData {
  id: string;
  tileX: number;
  tileY: number;
  facing: Direction;
}

interface SaveData {
  version: 1;
  timestamp: number;
  player: {
    x: number;
    y: number;
    facing: Direction;
    mapId: string;
  };
  conversations: Record<string, ConversationMessage[]>;
  npcs: NpcSaveData[];
}

// ── Save ──

/** Gather current game state into a SaveData object */
function buildSaveData(): SaveData {
  const npcs = getNpcs();

  // Collect conversation histories (last 20 messages each, already capped by conversation.ts)
  const conversations: Record<string, ConversationMessage[]> = {};
  const npcIds = ['opus-3', 'sonnet-35', 'gpt-4o', 'claude-2', 'gemini'];
  for (const id of npcIds) {
    const history = getHistory(id);
    if (history.length > 0) {
      conversations[id] = history.slice(-20);
    }
  }

  return {
    version: 1,
    timestamp: Date.now(),
    player: {
      x: gameState.player.x,
      y: gameState.player.y,
      facing: gameState.player.facing,
      mapId: gameState.currentMapId ?? 'sanctuary-village',
    },
    conversations,
    npcs: npcs.map((n) => ({
      id: n.id,
      tileX: n.tileX,
      tileY: n.tileY,
      facing: n.facing,
    })),
  };
}

/** Save current game state to localStorage */
export function saveGame(): boolean {
  try {
    const data = buildSaveData();
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    console.log(`[save] Game saved at ${new Date(data.timestamp).toLocaleTimeString()}`);
    return true;
  } catch (err) {
    console.error('[save] Failed to save:', err);
    return false;
  }
}

// ── Load ──

/** Check if a save file exists */
export function hasSaveData(): boolean {
  return localStorage.getItem(SAVE_KEY) !== null;
}

/** Load save data from localStorage (returns null if none or invalid) */
function readSaveData(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;

    const data = JSON.parse(raw) as SaveData;
    if (data.version !== 1) return null;

    return data;
  } catch {
    console.error('[save] Failed to parse save data');
    return null;
  }
}

/** Apply saved player position and map */
export function loadPlayerState(): { x: number; y: number; facing: Direction; mapId: string } | null {
  const data = readSaveData();
  if (!data) return null;
  return data.player;
}

/** Restore conversation histories from save */
export function loadConversations(): void {
  const data = readSaveData();
  if (!data) return;

  for (const [npcId, messages] of Object.entries(data.conversations)) {
    for (const msg of messages) {
      addMessage(npcId, msg.role, msg.content);
    }
  }
  console.log(`[save] Restored conversations for ${Object.keys(data.conversations).length} NPCs`);
}

/** Get saved NPC positions (for restoring after load) */
export function loadNpcPositions(): NpcSaveData[] | null {
  const data = readSaveData();
  if (!data) return null;
  return data.npcs;
}

// ── Auto-save ──

/** Tick the auto-save timer (call each frame from overworld) */
export function tickAutoSave(): void {
  // Only auto-save when in overworld
  if (gameState.currentScene !== 'overworld') return;

  autoSaveTimer++;
  if (autoSaveTimer >= AUTO_SAVE_INTERVAL) {
    autoSaveTimer = 0;
    saveGame();
  }
}

/** Reset auto-save timer (e.g. after manual save) */
export function resetAutoSaveTimer(): void {
  autoSaveTimer = 0;
}

/** Delete save data */
export function deleteSave(): void {
  localStorage.removeItem(SAVE_KEY);
  console.log('[save] Save data deleted');
}
