// ── Observer UI ──
// When the player presses A while adjacent to two conversing NPCs,
// shows alternating dialogue in the text box. Player can press B to leave.
// Does NOT auto-trigger — requires explicit A-button interaction.

import { gameState } from '../../core/state.js';
import { isJustPressed } from '../../core/input.js';
import { getActiveConversation, getConversationNpcIds, forceEndConversation } from './npc-conversation.js';
import { getNpcs } from '../npc/npc-engine.js';
import { renderDialogueBox, resetArrowBlink } from '../dialogue/dialogue-box.js';

// ── Constants ──

const OBSERVE_RANGE = 2; // Must be within 2 tiles of a conversing NPC
const CHARS_PER_LINE = 34;
const LINES_PER_PAGE = 2;
const DISMISS_COOLDOWN = 60; // 1 second before observer can re-trigger after dismissal

// ── State ──

let isObserving = false;
let displayedExchangeIndex = -1;
let displayedCharCount = 0;
let tickCounter = 0;
let dismissTimer = 0; // Cooldown after dismissal to prevent re-entry

const FRAMES_PER_CHAR = 2; // Typewriter speed for observed text

// ── Word Wrapping ──

function wordWrapText(text: string): string {
  if (!text) return '';
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if (!word) continue;
    if (currentLine === '') {
      currentLine = word;
    } else if (currentLine.length + 1 + word.length <= CHARS_PER_LINE) {
      currentLine += ' ' + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);

  // Take first LINES_PER_PAGE lines
  return lines.slice(0, LINES_PER_PAGE).join('\n');
}

// ── Proximity Check ──

function isPlayerNearConversation(): boolean {
  const ids = getConversationNpcIds();
  if (!ids) return false;

  const npcs = getNpcs();
  const npcA = npcs.find((n) => n.id === ids[0]);
  const npcB = npcs.find((n) => n.id === ids[1]);
  if (!npcA || !npcB) return false;

  const px = gameState.player.x;
  const py = gameState.player.y;

  const distA = Math.abs(px - npcA.tileX) + Math.abs(py - npcA.tileY);
  const distB = Math.abs(px - npcB.tileX) + Math.abs(py - npcB.tileY);

  return distA <= OBSERVE_RANGE || distB <= OBSERVE_RANGE;
}

// ── Force close ──

function closeObserver(): void {
  isObserving = false;
  displayedExchangeIndex = -1;
  displayedCharCount = 0;
  dismissTimer = DISMISS_COOLDOWN;
  if (gameState.currentScene === 'dialogue') {
    gameState.currentScene = 'overworld';
  }
}

// ── Public API ──

/** Try to enter observe mode — called from interactions when A is pressed near conversing NPCs */
export function tryEnterObserveMode(): boolean {
  if (isObserving) return false;
  if (dismissTimer > 0) return false;

  const conv = getActiveConversation();
  if (!conv || !conv.isActive) return false;
  if (!isPlayerNearConversation()) return false;

  isObserving = true;
  displayedExchangeIndex = Math.max(0, conv.exchanges.length - 1);
  displayedCharCount = 0;
  tickCounter = 0;
  gameState.currentScene = 'dialogue';
  resetArrowBlink();
  return true;
}

/** Update observer mode (call each tick) */
export function updateObserver(): void {
  // Count down dismiss cooldown even when not observing
  if (dismissTimer > 0) {
    dismissTimer--;
  }

  const conv = getActiveConversation();

  // Conversation ended while observing — exit cleanly
  if (!conv || !conv.isActive) {
    if (isObserving) {
      closeObserver();
    }
    return;
  }

  if (!isObserving) return;

  // B to stop observing — ALWAYS works, regardless of stream state
  if (isJustPressed('b')) {
    closeObserver();
    return;
  }

  // Track latest exchange
  if (conv.exchanges.length > 0) {
    const latestIdx = conv.exchanges.length - 1;
    if (latestIdx !== displayedExchangeIndex) {
      displayedExchangeIndex = latestIdx;
      displayedCharCount = 0;
      tickCounter = 0;
      resetArrowBlink();
    }
  }

  // Typewriter effect
  if (displayedExchangeIndex >= 0 && displayedExchangeIndex < conv.exchanges.length) {
    const exchange = conv.exchanges[displayedExchangeIndex];
    const wrappedText = wordWrapText(exchange.text);

    if (displayedCharCount < wrappedText.length) {
      tickCounter++;
      if (tickCounter >= FRAMES_PER_CHAR) {
        tickCounter = 0;
        displayedCharCount++;
      }
    }

    // A to show all text instantly
    if (isJustPressed('a') && displayedCharCount < wrappedText.length) {
      displayedCharCount = wrappedText.length;
    }
  }
}

/** Render the observer dialogue box */
export function renderObserver(ctx: CanvasRenderingContext2D): void {
  if (!isObserving) return;

  const conv = getActiveConversation();
  if (!conv) return;

  if (displayedExchangeIndex < 0 || displayedExchangeIndex >= conv.exchanges.length) return;

  const exchange = conv.exchanges[displayedExchangeIndex];
  const wrappedText = wordWrapText(exchange.text);
  const isPageComplete = displayedCharCount >= wrappedText.length && exchange.isComplete;

  renderDialogueBox(
    ctx,
    exchange.speakerName,
    exchange.speakerColor,
    wrappedText,
    displayedCharCount,
    isPageComplete,
  );
}

/** Check if the observer mode is active */
export function isObserverActive(): boolean {
  return isObserving;
}
