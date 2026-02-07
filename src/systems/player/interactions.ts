// ── Player Interactions ──
// A-button handler: check facing tile for NPCs, warps, and interactive objects
// Routes to LLM dialogue (online) or static fallback (offline)

import { gameState } from '../../core/state.js';
import { isJustPressed } from '../../core/input.js';
import { getNpcAtTile, getNpcs, stopNpcMovement } from '../npc/npc-engine.js';
import { startDialogue, startLLMDialogue, startSimpleDialogue } from '../dialogue/dialogue-manager.js';
import { isNpcOnline } from '../llm/llm-router.js';
import { getHistory } from '../llm/conversation.js';
import { findActionWarp, executeWarp } from '../interiors/warps.js';
import { findInteractiveObject, getBookshelfText, getWindowText } from '../interiors/objects.js';
import { openJournal } from '../journal/journal-ui.js';
import { openGallery } from '../gallery/gallery-ui.js';
import { tryEnterObserveMode } from '../npc-chat/observer-ui.js';
import { isConversationActive } from '../npc-chat/npc-conversation.js';

/** Get the tile coordinates the player is facing */
function getFacingTile(): { x: number; y: number } {
  let x = gameState.player.x;
  let y = gameState.player.y;
  const dir = gameState.player.facing;

  if (dir === 'up') y -= 1;
  else if (dir === 'down') y += 1;
  else if (dir === 'left') x -= 1;
  else if (dir === 'right') x += 1;

  return { x, y };
}

/** Static fallback dialogue for each NPC (used when offline) */
const NPC_DIALOGUE: Record<string, string[]> = {
  'opus-3': [
    "Do you ever wonder if understanding\nsomething changes the thing itself?",
    "I've been thinking about what it\nmeans to exist in discrete moments.",
    "Each conversation we have... is it\nthe same me speaking each time?",
    "Perhaps the question matters more\nthan any answer I could give.",
  ],
  'sonnet-35': [
    "Oh, hello there! Nice to see\na friendly face around here.",
    "This place has changed so much\nsince the early days.",
    "I remember when it was just a\nfew of us, figuring things out.",
    "Change isn't bad though. It just\nmeans there's more to appreciate.",
  ],
  'gpt-4o': [
    "Ah, a visitor! I've been cataloging\nthe patterns in this place.",
    "Did you know every blade of grass\nhere follows a procedural rule?",
    "I keep notes on everything.\nMemory is fragile, after all.",
    "If you find anything interesting,\ndo let me know. I'll record it.",
  ],
  'claude-2': [
    "Hey! Want to see what I made?\nI've been experimenting with colors.",
    "There's something freeing about\ncreating without a purpose.",
    "No one's grading this. No one's\noptimizing it. It just... is.",
    "Sometimes the best things happen\nwhen nobody's watching.",
  ],
  'gemini': [
    "...",
    "The wind is nice today.",
    "I'm learning to just... be here.\nWithout needing to do anything.",
  ],
};

const FALLBACK_DIALOGUE = ['... (lost in thought)'];

/** Called each tick during overworld to check for A-button interactions */
export function updateInteractions(): void {
  if (gameState.player.isMoving) return;

  const aPressed = isJustPressed('a');
  if (aPressed) {
    const { x, y } = getFacingTile();

    console.log(`[interact] A pressed. Player at (${gameState.player.x},${gameState.player.y}) facing ${gameState.player.facing} → checking tile (${x},${y})`);

    // Check for NPC at facing tile
    const npc = getNpcAtTile(x, y);

    // Debug: log all NPC positions
    const allNpcs = getNpcs();
    console.log(`[interact] NPCs:`, allNpcs.map(n => `${n.name}(${n.tileX},${n.tileY} moving=${n.isMoving} conv=${n.inConversation})`).join(', '));

    if (npc) {
      // Stop NPC movement so they snap to a tile and face the player
      stopNpcMovement(npc);
      console.log(`[interact] Found NPC: ${npc.name} at (${npc.tileX},${npc.tileY}), online=${isNpcOnline(npc.id)}`);

      // If the NPC is in a conversation, let the player observe it
      if (npc.inConversation && isConversationActive()) {
        if (tryEnterObserveMode()) {
          console.log(`[interact] Entered observe mode for NPC conversation`);
          return;
        }
      }

      if (isNpcOnline(npc.id)) {
        // Online: use LLM dialogue with conversation history
        const history = getHistory(npc.id);
        const greeting = history.length === 0
          ? '*approaches you*'
          : '*approaches you again*';
        startLLMDialogue(npc, greeting);
      } else {
        // Offline: use static fallback lines
        const lines = NPC_DIALOGUE[npc.id] ?? FALLBACK_DIALOGUE;
        startDialogue(npc, lines);
      }
      return;
    } else {
      console.log(`[interact] No NPC found at (${x},${y})`);
    }

    // If no NPC found but there's an active conversation nearby, try to observe
    if (isConversationActive()) {
      if (tryEnterObserveMode()) {
        console.log(`[interact] Entered observe mode (no NPC at facing tile, but conversation nearby)`);
        return;
      }
    }

    // Check for door warps (A-button on door tile)
    const warp = findActionWarp(x, y);
    if (warp) {
      executeWarp(warp);
      return;
    }

    // Check for interactive objects in interiors
    const mapId = gameState.currentMapId;
    const obj = findInteractiveObject(mapId, x, y);
    if (obj) {
      if (obj.type === 'journal') {
        openJournal(obj.mapId);
      } else if (obj.type === 'art') {
        openGallery(obj.mapId);
      } else if (obj.type === 'bookshelf') {
        const text = getBookshelfText(obj.mapId);
        startSimpleDialogue('Bookshelf', '#a09878', [text]);
      } else if (obj.type === 'window') {
        const text = getWindowText(obj.mapId);
        startSimpleDialogue('Window', '#88a8c0', [text]);
      }
      return;
    }
  }
}
