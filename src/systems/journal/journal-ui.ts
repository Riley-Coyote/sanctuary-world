// ── Journal UI ──
// Full-screen overlay for reading journal entries
// GBA-style bordered frame, scrollable content, entry navigation
// Controls: Up/Down scroll, Left/Right change entry, B close

import { gameState } from '../../core/state.js';
import { isJustPressed } from '../../core/input.js';
import { getJournalEntries } from './journal-data.js';
import type { JournalEntry } from '../../types/index.js';

// ── Layout constants (240×160 native) ──

const FRAME_X = 6;
const FRAME_Y = 6;
const FRAME_W = 228;
const FRAME_H = 148;

const TITLE_Y = 16;
const DATE_Y = 27;
const SEPARATOR_Y = 33;
const CONTENT_Y = 38;
const CONTENT_BOTTOM = 138;
const FOOTER_Y = 146;

const TEXT_X = 14;
const TEXT_RIGHT = 226;
const CHARS_PER_LINE = 30;
const LINE_HEIGHT = 10;
const VISIBLE_LINES = Math.floor((CONTENT_BOTTOM - CONTENT_Y) / LINE_HEIGHT);

const FONT = '7px monospace';

// ── State ──

interface JournalState {
  entries: JournalEntry[];
  currentEntry: number;
  lines: string[];       // word-wrapped lines of current entry
  scrollOffset: number;  // first visible line index
}

let state: JournalState | null = null;

// ── Word wrapping ──

function wrapText(text: string): string[] {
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

  return lines;
}

function loadEntry(): void {
  if (!state) return;
  const entry = state.entries[state.currentEntry];
  state.lines = wrapText(entry.content);
  state.scrollOffset = 0;
}

// ── Public API ──

/** Open the journal viewer for a given interior map */
export function openJournal(mapId: string): void {
  const entries = getJournalEntries(mapId);
  if (entries.length === 0) return;

  state = {
    entries,
    currentEntry: 0,
    lines: [],
    scrollOffset: 0,
  };
  loadEntry();
  gameState.currentScene = 'journal';
}

/** Update journal input each tick */
export function updateJournal(): void {
  if (!state) return;

  // Close
  if (isJustPressed('b')) {
    state = null;
    gameState.currentScene = 'overworld';
    return;
  }

  const maxScroll = Math.max(0, state.lines.length - VISIBLE_LINES);

  // Scroll content
  if (isJustPressed('up')) {
    state.scrollOffset = Math.max(0, state.scrollOffset - 1);
  }
  if (isJustPressed('down')) {
    state.scrollOffset = Math.min(maxScroll, state.scrollOffset + 1);
  }

  // Navigate entries
  if (isJustPressed('left')) {
    if (state.currentEntry > 0) {
      state.currentEntry--;
      loadEntry();
    }
  }
  if (isJustPressed('right')) {
    if (state.currentEntry < state.entries.length - 1) {
      state.currentEntry++;
      loadEntry();
    }
  }
}

/** Render the journal overlay */
export function renderJournal(ctx: CanvasRenderingContext2D): void {
  if (!state) return;

  const entry = state.entries[state.currentEntry];

  // ── Background frame ──
  ctx.fillStyle = 'rgba(24, 20, 16, 0.96)';
  ctx.fillRect(FRAME_X, FRAME_Y, FRAME_W, FRAME_H);

  // Outer border
  ctx.strokeStyle = '#c8b888';
  ctx.lineWidth = 1;
  ctx.strokeRect(FRAME_X + 0.5, FRAME_Y + 0.5, FRAME_W - 1, FRAME_H - 1);

  // Inner border
  ctx.strokeStyle = '#6b5c3a';
  ctx.strokeRect(FRAME_X + 1.5, FRAME_Y + 1.5, FRAME_W - 3, FRAME_H - 3);

  // Inner accent border
  ctx.strokeStyle = '#8a7a52';
  ctx.strokeRect(FRAME_X + 2.5, FRAME_Y + 2.5, FRAME_W - 5, FRAME_H - 5);

  // ── Title ──
  ctx.font = FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#f0e8c8';
  ctx.fillText(entry.title, 120, TITLE_Y);

  // ── Date + mood ──
  ctx.fillStyle = '#a09878';
  ctx.fillText(`${entry.date}  ~  ${entry.mood}`, 120, DATE_Y);

  // ── Separator ──
  ctx.strokeStyle = '#6b5c3a';
  ctx.beginPath();
  ctx.moveTo(TEXT_X, SEPARATOR_Y);
  ctx.lineTo(TEXT_RIGHT, SEPARATOR_Y);
  ctx.stroke();

  // ── Content (clipped to content area) ──
  ctx.save();
  ctx.beginPath();
  ctx.rect(FRAME_X + 3, CONTENT_Y - 2, FRAME_W - 6, CONTENT_BOTTOM - CONTENT_Y + 2);
  ctx.clip();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#d8d0b8';

  const visibleLines = state.lines.slice(state.scrollOffset, state.scrollOffset + VISIBLE_LINES);
  for (let i = 0; i < visibleLines.length; i++) {
    ctx.fillText(visibleLines[i], TEXT_X, CONTENT_Y + i * LINE_HEIGHT);
  }

  ctx.restore();

  // ── Scroll indicators ──
  if (state.scrollOffset > 0) {
    drawScrollArrow(ctx, 120, CONTENT_Y - 4, 'up');
  }
  if (state.scrollOffset < state.lines.length - VISIBLE_LINES) {
    drawScrollArrow(ctx, 120, CONTENT_BOTTOM + 1, 'down');
  }

  // ── Footer: entry counter + nav hints ──
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a09878';
  ctx.fillText(
    `Entry ${state.currentEntry + 1} of ${state.entries.length}`,
    120,
    FOOTER_Y,
  );

  // Left/right arrows for entry navigation
  if (state.currentEntry > 0) {
    ctx.fillStyle = '#c8b888';
    drawNavArrow(ctx, TEXT_X, FOOTER_Y + 3, 'left');
  }
  if (state.currentEntry < state.entries.length - 1) {
    ctx.fillStyle = '#c8b888';
    drawNavArrow(ctx, TEXT_RIGHT - 4, FOOTER_Y + 3, 'right');
  }
}

// ── Drawing helpers ──

function drawScrollArrow(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 'up' | 'down'): void {
  ctx.fillStyle = '#a09878';
  ctx.beginPath();
  if (dir === 'up') {
    ctx.moveTo(x - 3, y + 3);
    ctx.lineTo(x + 3, y + 3);
    ctx.lineTo(x, y);
  } else {
    ctx.moveTo(x - 3, y);
    ctx.lineTo(x + 3, y);
    ctx.lineTo(x, y + 3);
  }
  ctx.closePath();
  ctx.fill();
}

function drawNavArrow(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 'left' | 'right'): void {
  ctx.beginPath();
  if (dir === 'left') {
    ctx.moveTo(x + 4, y - 3);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 4, y + 3);
  } else {
    ctx.moveTo(x, y - 3);
    ctx.lineTo(x + 4, y);
    ctx.lineTo(x, y + 3);
  }
  ctx.closePath();
  ctx.fill();
}
