// ── Dialogue Manager ──
// Controls conversation flow: start/close, typewriter effect, page advancement
// Handles A (advance/instant-fill) and B (close) input during dialogue

import { gameState } from '../../core/state.js';
import { isJustPressed } from '../../core/input.js';
import { renderDialogueBox, resetArrowBlink } from './dialogue-box.js';
import {
  renderChoiceMenu,
  updateChoiceInput,
  isChoiceActive,
  getChoiceResult,
  resetChoice,
} from './choice-menu.js';
import type { NpcState } from '../../types/index.js';

const CHARS_PER_SECOND = 30;
const FRAMES_PER_CHAR = Math.round(60 / CHARS_PER_SECOND); // 2 frames per char

interface ActiveDialogue {
  npc: NpcState;
  pages: string[];
  currentPage: number;
  charIndex: number;
  isPageComplete: boolean;
  tickCounter: number;
}

let activeDialogue: ActiveDialogue | null = null;

/** Get the direction an NPC should face to look at the player */
function faceTowardPlayer(npc: NpcState): void {
  const dx = gameState.player.x - npc.tileX;
  const dy = gameState.player.y - npc.tileY;

  if (Math.abs(dx) > Math.abs(dy)) {
    npc.facing = dx > 0 ? 'right' : 'left';
  } else {
    npc.facing = dy > 0 ? 'down' : 'up';
  }
}

/** Start a dialogue with an NPC */
export function startDialogue(npc: NpcState, pages: string[]): void {
  // NPC turns to face the player
  faceTowardPlayer(npc);

  activeDialogue = {
    npc,
    pages,
    currentPage: 0,
    charIndex: 0,
    isPageComplete: false,
    tickCounter: 0,
  };

  gameState.currentScene = 'dialogue';
  resetArrowBlink();
}

/** Close the active dialogue */
function closeDialogue(): void {
  if (!activeDialogue) return;
  activeDialogue = null;
  resetChoice();
  gameState.currentScene = 'overworld';
}

/** Update dialogue state each tick */
export function updateDialogue(): void {
  if (!activeDialogue) return;

  // Handle choice menu if active
  if (isChoiceActive()) {
    updateChoiceInput();
    const result = getChoiceResult();
    if (result !== null) {
      resetChoice();
      closeDialogue();
    }
    return;
  }

  // B button closes dialogue at any point
  if (isJustPressed('b')) {
    closeDialogue();
    return;
  }

  // A button: instant-fill current page OR advance to next page
  if (isJustPressed('a')) {
    if (!activeDialogue.isPageComplete) {
      // Instant-fill: reveal all text on this page
      const pageText = activeDialogue.pages[activeDialogue.currentPage];
      activeDialogue.charIndex = pageText.length;
      activeDialogue.isPageComplete = true;
      resetArrowBlink();
    } else {
      // Advance to next page or close dialogue
      activeDialogue.currentPage++;
      if (activeDialogue.currentPage >= activeDialogue.pages.length) {
        closeDialogue();
      } else {
        activeDialogue.charIndex = 0;
        activeDialogue.isPageComplete = false;
        activeDialogue.tickCounter = 0;
      }
    }
    return;
  }

  // Typewriter: advance characters over time
  if (!activeDialogue.isPageComplete) {
    activeDialogue.tickCounter++;

    if (activeDialogue.tickCounter >= FRAMES_PER_CHAR) {
      activeDialogue.tickCounter = 0;
      activeDialogue.charIndex++;

      const pageText = activeDialogue.pages[activeDialogue.currentPage];

      // Skip over newline characters without a pause
      while (
        activeDialogue.charIndex < pageText.length &&
        pageText[activeDialogue.charIndex] === '\n'
      ) {
        activeDialogue.charIndex++;
      }

      if (activeDialogue.charIndex >= pageText.length) {
        activeDialogue.charIndex = pageText.length;
        activeDialogue.isPageComplete = true;
        resetArrowBlink();
      }
    }
  }
}

/** Render the dialogue UI */
export function renderDialogue(ctx: CanvasRenderingContext2D): void {
  if (!activeDialogue) return;

  const pageText = activeDialogue.pages[activeDialogue.currentPage];

  renderDialogueBox(
    ctx,
    activeDialogue.npc.name,
    activeDialogue.npc.color,
    pageText,
    activeDialogue.charIndex,
    activeDialogue.isPageComplete
  );

  if (isChoiceActive()) {
    renderChoiceMenu(ctx);
  }
}

/** Check if dialogue is currently active */
export function isDialogueActive(): boolean {
  return activeDialogue !== null;
}
