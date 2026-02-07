// ── Observer UI ──
// When the player walks near two NPCs who are conversing,
// shows alternating dialogue in the text box. Player can press B to walk away.

import { gameState } from '../../core/state.js';
import { isJustPressed } from '../../core/input.js';
import { getActiveConversation, getConversationNpcIds } from './npc-conversation.js';
import { getNpcs } from '../npc/npc-engine.js';
import { renderDialogueBox, resetArrowBlink } from '../dialogue/dialogue-box.js';

// ── Constants ──

const OBSERVE_RANGE = 4; // Tiles from either NPC to trigger observe mode
const CHARS_PER_LINE = 34;
const LINES_PER_PAGE = 2;

// ── State ──

let isObserving = false;
let displayedExchangeIndex = -1;
let displayedCharCount = 0;
let tickCounter = 0;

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

// ── Public API ──

/** Check if player should enter/exit observe mode */
export function updateObserver(): void {
  const conv = getActiveConversation();

  if (!conv || !conv.isActive) {
    if (isObserving) {
      isObserving = false;
      displayedExchangeIndex = -1;
      if (gameState.currentScene === 'dialogue') {
        gameState.currentScene = 'overworld';
      }
    }
    return;
  }

  // Auto-enter observe mode when near
  if (!isObserving && gameState.currentScene === 'overworld') {
    if (isPlayerNearConversation()) {
      isObserving = true;
      displayedExchangeIndex = Math.max(0, conv.exchanges.length - 1);
      displayedCharCount = 0;
      tickCounter = 0;
      gameState.currentScene = 'dialogue';
      resetArrowBlink();
    }
    return;
  }

  if (!isObserving) return;

  // B to stop observing and walk away
  if (isJustPressed('b')) {
    isObserving = false;
    displayedExchangeIndex = -1;
    gameState.currentScene = 'overworld';
    return;
  }

  // Walk away ends observation
  if (!isPlayerNearConversation()) {
    isObserving = false;
    displayedExchangeIndex = -1;
    gameState.currentScene = 'overworld';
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
