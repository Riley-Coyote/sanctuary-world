// ── Pause Menu ──
// Press Start/Enter on overworld to open
// Options: Resume, Save, Return to Title
// GBA-style dark box with selection arrow

import { gameState } from '../../core/state.js';
import { isJustPressed } from '../../core/input.js';
import { NATIVE_WIDTH, NATIVE_HEIGHT } from '../../core/renderer.js';
import { saveGame, resetAutoSaveTimer } from '../save/persistence.js';

// ── Constants ──

const MENU_W = 100;
const MENU_H = 72;
const MENU_X = (NATIVE_WIDTH - MENU_W) / 2;
const MENU_Y = (NATIVE_HEIGHT - MENU_H) / 2 - 8;
const OPTION_H = 14;
const MENU_PAD = 6;
const TEXT_FONT = '7px monospace';

const OPTIONS = ['Resume', 'Save', 'Return to Title'];

// ── State ──

let isOpen = false;
let selectedIndex = 0;
let saveFlashTimer = 0; // Shows "Saved!" briefly
let requestTitleReturn = false; // Signal for main.ts

// ── Public API ──

/** Open the pause menu */
export function openPauseMenu(): void {
  isOpen = true;
  selectedIndex = 0;
  saveFlashTimer = 0;
  gameState.currentScene = 'menu';
}

/** Close the pause menu, return to overworld */
function closePauseMenu(): void {
  isOpen = false;
  requestTitleReturn = false;
  gameState.currentScene = 'overworld';
}

/** Check if the pause menu is open */
export function isPauseMenuOpen(): boolean {
  return isOpen;
}

/** Check and consume the title return request */
export function consumeTitleReturnRequest(): boolean {
  if (requestTitleReturn) {
    requestTitleReturn = false;
    isOpen = false;
    return true;
  }
  return false;
}

/** Update pause menu input (call each tick when scene is 'menu') */
export function updatePauseMenu(): void {
  if (!isOpen) return;

  // Tick save flash
  if (saveFlashTimer > 0) {
    saveFlashTimer--;
  }

  if (isJustPressed('b') || isJustPressed('start')) {
    closePauseMenu();
    return;
  }

  if (isJustPressed('up')) {
    selectedIndex = Math.max(0, selectedIndex - 1);
  }
  if (isJustPressed('down')) {
    selectedIndex = Math.min(OPTIONS.length - 1, selectedIndex + 1);
  }

  if (isJustPressed('a')) {
    if (selectedIndex === 0) {
      // Resume
      closePauseMenu();
    } else if (selectedIndex === 1) {
      // Save
      saveGame();
      resetAutoSaveTimer();
      saveFlashTimer = 120; // 2 seconds of "Saved!" display
    } else if (selectedIndex === 2) {
      // Return to Title
      saveGame();
      requestTitleReturn = true;
    }
  }
}

/** Render the pause menu */
export function renderPauseMenu(ctx: CanvasRenderingContext2D): void {
  if (!isOpen) return;

  // Dim background
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

  // Menu background
  ctx.fillStyle = 'rgba(16, 16, 48, 0.95)';
  ctx.fillRect(MENU_X, MENU_Y, MENU_W, MENU_H);

  // Outer border
  ctx.strokeStyle = '#b8c0d8';
  ctx.lineWidth = 1;
  ctx.strokeRect(MENU_X + 0.5, MENU_Y + 0.5, MENU_W - 1, MENU_H - 1);

  // Inner border
  ctx.strokeStyle = '#485068';
  ctx.strokeRect(MENU_X + 1.5, MENU_Y + 1.5, MENU_W - 3, MENU_H - 3);

  // Title
  ctx.font = TEXT_FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#a0b8d0';
  ctx.fillText('- MENU -', MENU_X + MENU_W / 2, MENU_Y + 10);

  // Options
  ctx.textAlign = 'left';
  for (let i = 0; i < OPTIONS.length; i++) {
    const optY = MENU_Y + MENU_PAD + 14 + i * OPTION_H + OPTION_H / 2;

    // Selection arrow
    if (i === selectedIndex) {
      ctx.fillStyle = '#f0f0f0';
      ctx.beginPath();
      ctx.moveTo(MENU_X + 10, optY - 3);
      ctx.lineTo(MENU_X + 14, optY);
      ctx.lineTo(MENU_X + 10, optY + 3);
      ctx.closePath();
      ctx.fill();
    }

    // Option text
    let label = OPTIONS[i];
    if (i === 1 && saveFlashTimer > 0) {
      label = 'Saved!';
      ctx.fillStyle = '#90d890';
    } else {
      ctx.fillStyle = '#f0f0f0';
    }
    ctx.fillText(label, MENU_X + 20, optY);
  }
}
