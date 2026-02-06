// ── Gallery UI ──
// Overlay for viewing art pieces in NPC houses
// Shows title and text description of the artwork
// Controls: Left/Right navigate pieces, B close

import { gameState } from '../../core/state.js';
import { isJustPressed } from '../../core/input.js';
import { getArtPieces } from './gallery-data.js';
import type { ArtPiece } from '../../types/index.js';

// ── Layout constants (240×160 native) ──

const FRAME_X = 10;
const FRAME_Y = 10;
const FRAME_W = 220;
const FRAME_H = 140;

const TITLE_Y = 22;
const SEPARATOR_Y = 32;
const DESC_Y = 38;
const DESC_BOTTOM = 134;
const FOOTER_Y = 144;

const TEXT_X = 18;
const TEXT_RIGHT = 222;
const CHARS_PER_LINE = 28;
const LINE_HEIGHT = 10;
const VISIBLE_LINES = Math.floor((DESC_BOTTOM - DESC_Y) / LINE_HEIGHT);

const FONT = '7px monospace';

// ── State ──

interface GalleryState {
  pieces: ArtPiece[];
  currentPiece: number;
  lines: string[];
  scrollOffset: number;
}

let state: GalleryState | null = null;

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

function loadPiece(): void {
  if (!state) return;
  const piece = state.pieces[state.currentPiece];
  state.lines = wrapText(piece.description);
  state.scrollOffset = 0;
}

// ── Public API ──

/** Open the gallery viewer for a given interior map */
export function openGallery(mapId: string): void {
  const pieces = getArtPieces(mapId);
  if (pieces.length === 0) return;

  state = {
    pieces,
    currentPiece: 0,
    lines: [],
    scrollOffset: 0,
  };
  loadPiece();
  gameState.currentScene = 'gallery';
}

/** Update gallery input each tick */
export function updateGallery(): void {
  if (!state) return;

  // Close
  if (isJustPressed('b') || isJustPressed('a')) {
    state = null;
    gameState.currentScene = 'overworld';
    return;
  }

  const maxScroll = Math.max(0, state.lines.length - VISIBLE_LINES);

  // Scroll description
  if (isJustPressed('up')) {
    state.scrollOffset = Math.max(0, state.scrollOffset - 1);
  }
  if (isJustPressed('down')) {
    state.scrollOffset = Math.min(maxScroll, state.scrollOffset + 1);
  }

  // Navigate pieces
  if (isJustPressed('left')) {
    if (state.currentPiece > 0) {
      state.currentPiece--;
      loadPiece();
    }
  }
  if (isJustPressed('right')) {
    if (state.currentPiece < state.pieces.length - 1) {
      state.currentPiece++;
      loadPiece();
    }
  }
}

/** Render the gallery overlay */
export function renderGallery(ctx: CanvasRenderingContext2D): void {
  if (!state) return;

  const piece = state.pieces[state.currentPiece];

  // ── Background frame ──
  ctx.fillStyle = 'rgba(16, 16, 32, 0.96)';
  ctx.fillRect(FRAME_X, FRAME_Y, FRAME_W, FRAME_H);

  // Outer border
  ctx.strokeStyle = '#b8c0d8';
  ctx.lineWidth = 1;
  ctx.strokeRect(FRAME_X + 0.5, FRAME_Y + 0.5, FRAME_W - 1, FRAME_H - 1);

  // Inner border
  ctx.strokeStyle = '#485068';
  ctx.strokeRect(FRAME_X + 1.5, FRAME_Y + 1.5, FRAME_W - 3, FRAME_H - 3);

  // ── Title ──
  ctx.font = FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#f0f0f0';
  ctx.fillText(`"${piece.title}"`, 120, TITLE_Y);

  // ── Separator ──
  ctx.strokeStyle = '#485068';
  ctx.beginPath();
  ctx.moveTo(TEXT_X, SEPARATOR_Y);
  ctx.lineTo(TEXT_RIGHT, SEPARATOR_Y);
  ctx.stroke();

  // ── Description (clipped) ──
  ctx.save();
  ctx.beginPath();
  ctx.rect(FRAME_X + 3, DESC_Y - 2, FRAME_W - 6, DESC_BOTTOM - DESC_Y + 2);
  ctx.clip();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#c8c8d8';

  const visibleLines = state.lines.slice(state.scrollOffset, state.scrollOffset + VISIBLE_LINES);
  for (let i = 0; i < visibleLines.length; i++) {
    ctx.fillText(visibleLines[i], TEXT_X, DESC_Y + i * LINE_HEIGHT);
  }

  ctx.restore();

  // ── Scroll indicators ──
  if (state.scrollOffset > 0) {
    drawArrow(ctx, 120, DESC_Y - 4, 'up');
  }
  if (state.scrollOffset < state.lines.length - VISIBLE_LINES) {
    drawArrow(ctx, 120, DESC_BOTTOM + 1, 'down');
  }

  // ── Footer ──
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8088a0';
  ctx.fillText(
    `Piece ${state.currentPiece + 1} of ${state.pieces.length}`,
    120,
    FOOTER_Y,
  );

  // Nav arrows
  if (state.currentPiece > 0) {
    ctx.fillStyle = '#b8c0d8';
    drawNavArrow(ctx, TEXT_X, FOOTER_Y + 3, 'left');
  }
  if (state.currentPiece < state.pieces.length - 1) {
    ctx.fillStyle = '#b8c0d8';
    drawNavArrow(ctx, TEXT_RIGHT - 4, FOOTER_Y + 3, 'right');
  }
}

// ── Drawing helpers ──

function drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 'up' | 'down'): void {
  ctx.fillStyle = '#8088a0';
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
