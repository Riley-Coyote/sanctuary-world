// ── Choice Menu ──
// Yes/No (or multi-option) prompts that appear above the dialogue box
// Arrow key to select, A to confirm

import { isJustPressed } from '../../core/input.js';

// Menu positioning (right-aligned, above the text box)
const MENU_X = 172;
const MENU_Y = 86;
const MENU_W = 64;
const OPTION_H = 14;
const MENU_PAD = 4;

interface ChoiceState {
  options: string[];
  selectedIndex: number;
  confirmed: boolean;
}

let choiceState: ChoiceState | null = null;

/** Show a choice menu with the given options */
export function showChoice(options: string[]): void {
  choiceState = {
    options,
    selectedIndex: 0,
    confirmed: false,
  };
}

/** Handle input for choice selection */
export function updateChoiceInput(): void {
  if (!choiceState || choiceState.confirmed) return;

  if (isJustPressed('up')) {
    choiceState.selectedIndex = Math.max(0, choiceState.selectedIndex - 1);
  }
  if (isJustPressed('down')) {
    choiceState.selectedIndex = Math.min(
      choiceState.options.length - 1,
      choiceState.selectedIndex + 1
    );
  }
  if (isJustPressed('a')) {
    choiceState.confirmed = true;
  }
}

/** Get the confirmed choice index, or null if not yet confirmed */
export function getChoiceResult(): number | null {
  if (!choiceState || !choiceState.confirmed) return null;
  return choiceState.selectedIndex;
}

/** Check if choice menu is currently active (awaiting input) */
export function isChoiceActive(): boolean {
  return choiceState !== null && !choiceState.confirmed;
}

/** Clear the choice state */
export function resetChoice(): void {
  choiceState = null;
}

/** Render the choice menu box */
export function renderChoiceMenu(ctx: CanvasRenderingContext2D): void {
  if (!choiceState) return;

  const menuH = choiceState.options.length * OPTION_H + MENU_PAD * 2;

  // Background
  ctx.fillStyle = 'rgba(16, 16, 48, 0.92)';
  ctx.fillRect(MENU_X, MENU_Y, MENU_W, menuH);

  // Outer border
  ctx.strokeStyle = '#b8c0d8';
  ctx.lineWidth = 1;
  ctx.strokeRect(MENU_X + 0.5, MENU_Y + 0.5, MENU_W - 1, menuH - 1);

  // Inner border
  ctx.strokeStyle = '#485068';
  ctx.strokeRect(MENU_X + 1.5, MENU_Y + 1.5, MENU_W - 3, menuH - 3);

  // Options
  ctx.font = '7px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < choiceState.options.length; i++) {
    const optY = MENU_Y + MENU_PAD + i * OPTION_H + OPTION_H / 2;

    // Selection arrow
    if (i === choiceState.selectedIndex) {
      ctx.fillStyle = '#f0f0f0';
      ctx.beginPath();
      ctx.moveTo(MENU_X + 6, optY - 3);
      ctx.lineTo(MENU_X + 10, optY);
      ctx.lineTo(MENU_X + 6, optY + 3);
      ctx.closePath();
      ctx.fill();
    }

    // Option text
    ctx.fillStyle = '#f0f0f0';
    ctx.fillText(choiceState.options[i], MENU_X + 14, optY);
  }
}
