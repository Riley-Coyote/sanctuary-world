// ── Dialogue Manager ──
// Controls conversation flow for both static (offline) and LLM (online) NPCs
// Static: page-based typewriter with A/B input (Phase 5 behavior)
// LLM: streaming tokens into dialogue box, Talk/Leave choice, text input

import { gameState } from '../../core/state.js';
import { isJustPressed, pauseGameInput, resumeGameInput } from '../../core/input.js';
import { renderDialogueBox, resetArrowBlink } from './dialogue-box.js';
import {
  renderChoiceMenu,
  updateChoiceInput,
  isChoiceActive,
  getChoiceResult,
  resetChoice,
  showChoice,
} from './choice-menu.js';
import { getLLMConfig } from '../llm/llm-router.js';
import { getSystemPrompt } from '../llm/prompts.js';
import { getHistory, addMessage } from '../llm/conversation.js';
import { streamLLMResponse } from '../llm/llm-client.js';
import type { NpcState } from '../../types/index.js';

// ── Constants ──

const CHARS_PER_SECOND = 30;
const FRAMES_PER_CHAR = Math.round(60 / CHARS_PER_SECOND);
const CHARS_PER_LINE = 34;
const LINES_PER_PAGE = 2;

// ── Dialogue State ──

type DialoguePhase =
  | 'static'
  | 'thinking'
  | 'streaming'
  | 'stream-done'
  | 'choice'
  | 'input';

interface ActiveDialogue {
  npc: NpcState;
  phase: DialoguePhase;
  // Page display (shared by static and LLM modes)
  pages: string[];
  currentPage: number;
  charIndex: number;
  isPageComplete: boolean;
  tickCounter: number;
  // LLM streaming
  streamedText: string;
  isStreamDone: boolean;
  // Text input
  inputEl: HTMLInputElement | null;
}

let active: ActiveDialogue | null = null;

// Async stream → game loop bridge
let pendingChunks: string[] = [];
let streamFinished = false;

// Animation timer (thinking dots, input cursor)
let animTimer = 0;

// ── Word Wrapping ──

function wordWrapToPages(text: string): string[] {
  if (!text) return [''];

  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(' ');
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
  }

  const pages: string[] = [];
  for (let i = 0; i < lines.length; i += LINES_PER_PAGE) {
    pages.push(lines.slice(i, i + LINES_PER_PAGE).join('\n'));
  }
  return pages.length > 0 ? pages : [''];
}

// ── Helpers ──

function faceTowardPlayer(npc: NpcState): void {
  const dx = gameState.player.x - npc.tileX;
  const dy = gameState.player.y - npc.tileY;
  if (Math.abs(dx) > Math.abs(dy)) {
    npc.facing = dx > 0 ? 'right' : 'left';
  } else {
    npc.facing = dy > 0 ? 'down' : 'up';
  }
}

function closeDialogue(): void {
  if (!active) return;
  if (active.inputEl) {
    active.inputEl.remove();
    resumeGameInput();
  }
  active = null;
  resetChoice();
  pendingChunks = [];
  streamFinished = false;
  gameState.currentScene = 'overworld';
}

// ── LLM Stream Management ──

function beginStream(npcId: string): void {
  pendingChunks = [];
  streamFinished = false;

  const config = getLLMConfig(npcId);
  if (!config) {
    pendingChunks.push('... (lost in thought)');
    streamFinished = true;
    return;
  }

  const systemPrompt = getSystemPrompt(npcId);
  const history = getHistory(npcId);

  (async () => {
    try {
      for await (const chunk of streamLLMResponse({
        provider: config.provider,
        modelId: config.modelId,
        systemPrompt,
        messages: history,
      })) {
        pendingChunks.push(chunk);
      }
    } catch (err) {
      console.error('LLM stream error:', err);
      if (pendingChunks.length === 0) {
        pendingChunks.push('... (lost in thought)');
      }
    }
    streamFinished = true;
  })();
}

function drainStreamBuffer(): void {
  if (!active) return;

  while (pendingChunks.length > 0) {
    active.streamedText += pendingChunks.shift()!;
  }

  if (streamFinished && !active.isStreamDone) {
    active.isStreamDone = true;
    // Save full response to conversation history
    if (active.streamedText && active.streamedText !== '... (lost in thought)') {
      addMessage(active.npc.id, 'assistant', active.streamedText);
    }
  }

  // Re-wrap text into display pages
  active.pages = wordWrapToPages(active.streamedText);
}

// ── Text Input ──

function createTextInput(): HTMLInputElement {
  const el = document.createElement('input');
  el.type = 'text';
  el.maxLength = 120;
  el.style.position = 'fixed';
  el.style.left = '-9999px';
  el.style.top = '0';
  el.style.opacity = '0';
  document.body.appendChild(el);
  el.focus();

  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && active?.phase === 'input') {
      const text = el.value.trim();
      if (text) submitInput(text);
    } else if (e.key === 'Escape' && active?.phase === 'input') {
      closeDialogue();
    }
  });

  return el;
}

function submitInput(text: string): void {
  if (!active) return;

  if (active.inputEl) {
    active.inputEl.remove();
    active.inputEl = null;
  }
  resumeGameInput();

  addMessage(active.npc.id, 'user', text);

  active.phase = 'thinking';
  active.streamedText = '';
  active.isStreamDone = false;
  active.pages = [''];
  active.currentPage = 0;
  active.charIndex = 0;
  active.isPageComplete = false;
  active.tickCounter = 0;
  animTimer = 0;

  beginStream(active.npc.id);
}

function enterInputMode(): void {
  if (!active) return;
  active.phase = 'input';
  animTimer = 0;
  pauseGameInput();
  active.inputEl = createTextInput();
}

// ── Public API ──

/** Start a static dialogue with pre-written pages (offline NPCs) */
export function startDialogue(npc: NpcState, pages: string[]): void {
  faceTowardPlayer(npc);
  active = {
    npc,
    phase: 'static',
    pages,
    currentPage: 0,
    charIndex: 0,
    isPageComplete: false,
    tickCounter: 0,
    streamedText: '',
    isStreamDone: false,
    inputEl: null,
  };
  gameState.currentScene = 'dialogue';
  resetArrowBlink();
}

/** Start an LLM-backed dialogue (online NPCs) */
export function startLLMDialogue(npc: NpcState, initialMessage?: string): void {
  faceTowardPlayer(npc);
  active = {
    npc,
    phase: 'thinking',
    pages: [''],
    currentPage: 0,
    charIndex: 0,
    isPageComplete: false,
    tickCounter: 0,
    streamedText: '',
    isStreamDone: false,
    inputEl: null,
  };
  gameState.currentScene = 'dialogue';
  animTimer = 0;

  const message = initialMessage ?? '*approaches you*';
  addMessage(npc.id, 'user', message);
  beginStream(npc.id);
}

// ── Update (called each tick in dialogue scene) ──

export function updateDialogue(): void {
  if (!active) return;

  // Choice menu takes priority
  if (isChoiceActive()) {
    updateChoiceInput();
    const result = getChoiceResult();
    if (result !== null) {
      resetChoice();
      if (result === 0) {
        enterInputMode();
      } else {
        closeDialogue();
      }
    }
    return;
  }

  if (active.phase === 'static') updateStatic();
  else if (active.phase === 'thinking') updateThinking();
  else if (active.phase === 'streaming' || active.phase === 'stream-done') updateStreaming();
  // 'input' phase is handled by the HTML input's event listeners
  // 'choice' phase is handled by the isChoiceActive() branch above
}

function updateStatic(): void {
  if (!active) return;

  if (isJustPressed('b')) {
    closeDialogue();
    return;
  }

  if (isJustPressed('a')) {
    if (!active.isPageComplete) {
      const pageText = active.pages[active.currentPage];
      active.charIndex = pageText.length;
      active.isPageComplete = true;
      resetArrowBlink();
    } else {
      active.currentPage++;
      if (active.currentPage >= active.pages.length) {
        closeDialogue();
      } else {
        active.charIndex = 0;
        active.isPageComplete = false;
        active.tickCounter = 0;
      }
    }
    return;
  }

  if (!active.isPageComplete) {
    active.tickCounter++;
    if (active.tickCounter >= FRAMES_PER_CHAR) {
      active.tickCounter = 0;
      active.charIndex++;
      const pageText = active.pages[active.currentPage];
      while (
        active.charIndex < pageText.length &&
        pageText[active.charIndex] === '\n'
      ) {
        active.charIndex++;
      }
      if (active.charIndex >= pageText.length) {
        active.charIndex = pageText.length;
        active.isPageComplete = true;
        resetArrowBlink();
      }
    }
  }
}

function updateThinking(): void {
  if (!active) return;
  animTimer++;

  // Check for stream data
  if (pendingChunks.length > 0 || streamFinished) {
    drainStreamBuffer();
    if (active.streamedText.length > 0) {
      active.phase = 'streaming';
    }
  }

  if (isJustPressed('b')) {
    closeDialogue();
  }
}

function updateStreaming(): void {
  if (!active) return;

  drainStreamBuffer();

  if (active.isStreamDone) {
    active.phase = 'stream-done';
  }

  const pageText = active.pages[active.currentPage] ?? '';
  const hasNextPage = active.currentPage < active.pages.length - 1;

  // Show all available text on current page
  active.charIndex = pageText.length;

  // Page is complete if there's a next page, or stream is done on last page
  if (hasNextPage || (active.isStreamDone && active.currentPage === active.pages.length - 1)) {
    if (!active.isPageComplete) {
      active.isPageComplete = true;
      resetArrowBlink();
    }
  } else {
    active.isPageComplete = false;
  }

  if (isJustPressed('a') && active.isPageComplete) {
    if (hasNextPage) {
      active.currentPage++;
      active.isPageComplete = false;
      resetArrowBlink();
    } else if (active.isStreamDone) {
      active.phase = 'choice';
      showChoice(['Talk', 'Leave']);
    }
  }

  if (isJustPressed('b')) {
    closeDialogue();
  }
}

// ── Render (called each frame in dialogue scene) ──

export function renderDialogue(ctx: CanvasRenderingContext2D): void {
  if (!active) return;

  if (active.phase === 'thinking') {
    const dots = '.'.repeat((Math.floor(animTimer / 20) % 3) + 1);
    renderDialogueBox(ctx, active.npc.name, active.npc.color, dots, dots.length, false);
    return;
  }

  if (active.phase === 'input') {
    animTimer++;
    const inputText = active.inputEl?.value ?? '';
    const cursor = (Math.floor(animTimer / 30) % 2 === 0) ? '|' : '';
    const display = inputText + cursor;
    renderDialogueBox(ctx, 'Keeper', '#a0b8c0', display, display.length, false);
    return;
  }

  // Static, streaming, stream-done, choice
  const pageText = active.pages[active.currentPage] ?? '';
  const showArrow = active.isPageComplete && !isChoiceActive();

  renderDialogueBox(
    ctx,
    active.npc.name,
    active.npc.color,
    pageText,
    active.charIndex,
    showArrow,
  );

  if (isChoiceActive()) {
    renderChoiceMenu(ctx);
  }
}

/** Start a simple dialogue without a real NPC (for objects like bookshelves/windows) */
export function startSimpleDialogue(name: string, color: string, pages: string[]): void {
  const fakeNpc: NpcState = {
    id: '__object__',
    name,
    color,
    tileX: 0,
    tileY: 0,
    homeTileX: 0,
    homeTileY: 0,
    facing: 'down',
    isMoving: false,
    moveProgress: 0,
    sourceTileX: 0,
    sourceTileY: 0,
    targetTileX: 0,
    targetTileY: 0,
    wanderPattern: 'stationary',
    wanderCooldown: 0,
    stepCount: 0,
    currentGoal: { type: 'idle' },
    goalCooldown: 0,
    inConversation: false,
    conversationPartner: null,
  };
  active = {
    npc: fakeNpc,
    phase: 'static',
    pages,
    currentPage: 0,
    charIndex: 0,
    isPageComplete: false,
    tickCounter: 0,
    streamedText: '',
    isStreamDone: false,
    inputEl: null,
  };
  gameState.currentScene = 'dialogue';
  resetArrowBlink();
}

/** Check if dialogue is currently active */
export function isDialogueActive(): boolean {
  return active !== null;
}
