// ── GBA-Style Dialogue Box Rendering ──
// Dark semi-transparent box at bottom of 240x160 viewport
// NPC name tab colored with accent, typewriter text, blinking arrow

// Box dimensions
const BOX_X = 2;
const BOX_Y = 120;
const BOX_W = 236;
const BOX_H = 38;

// Name tab (sits above the box)
const TAB_X = 6;
const TAB_Y = 112;
const TAB_H = 9;

// Text positioning
const TEXT_X = 8;
const TEXT_LINE1_Y = 126;
const TEXT_LINE2_Y = 139;
const TEXT_FONT = '7px monospace';

// Blinking advance arrow
const ARROW_X = 228;
const ARROW_Y = 152;

let arrowBlinkTimer = 0;

/** Draw the dark semi-transparent box with light border */
function drawBox(ctx: CanvasRenderingContext2D): void {
  // Background
  ctx.fillStyle = 'rgba(16, 16, 48, 0.9)';
  ctx.fillRect(BOX_X, BOX_Y, BOX_W, BOX_H);

  // Outer border (light)
  ctx.strokeStyle = '#b8c0d8';
  ctx.lineWidth = 1;
  ctx.strokeRect(BOX_X + 0.5, BOX_Y + 0.5, BOX_W - 1, BOX_H - 1);

  // Inner border (darker accent)
  ctx.strokeStyle = '#485068';
  ctx.strokeRect(BOX_X + 1.5, BOX_Y + 1.5, BOX_W - 3, BOX_H - 3);
}

/** Draw the NPC name tab above the box */
function drawNameTab(ctx: CanvasRenderingContext2D, name: string, color: string): void {
  ctx.font = TEXT_FONT;
  const nameWidth = ctx.measureText(name).width;
  const tabW = nameWidth + 10;

  // Tab background with NPC accent color
  ctx.fillStyle = color;
  ctx.fillRect(TAB_X, TAB_Y, tabW, TAB_H);

  // Tab border
  ctx.strokeStyle = '#b8c0d8';
  ctx.lineWidth = 1;
  ctx.strokeRect(TAB_X + 0.5, TAB_Y + 0.5, tabW - 1, TAB_H - 1);

  // Name text (dark shadow + white)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#181818';
  ctx.fillText(name, TAB_X + 6, TAB_Y + TAB_H / 2 + 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(name, TAB_X + 5, TAB_Y + TAB_H / 2);
}

/** Draw dialogue text with typewriter partial reveal */
function drawText(ctx: CanvasRenderingContext2D, text: string, charCount: number): void {
  const revealed = text.substring(0, charCount);
  const lines = revealed.split('\n');

  ctx.font = TEXT_FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#f0f0f0';

  if (lines[0]) ctx.fillText(lines[0], TEXT_X, TEXT_LINE1_Y);
  if (lines[1]) ctx.fillText(lines[1], TEXT_X, TEXT_LINE2_Y);
}

/** Draw the blinking down-arrow indicator */
function drawArrow(ctx: CanvasRenderingContext2D): void {
  arrowBlinkTimer++;
  if (arrowBlinkTimer % 40 < 20) return; // Blink off

  ctx.fillStyle = '#f0f0f0';
  ctx.beginPath();
  ctx.moveTo(ARROW_X, ARROW_Y);
  ctx.lineTo(ARROW_X + 6, ARROW_Y);
  ctx.lineTo(ARROW_X + 3, ARROW_Y + 4);
  ctx.closePath();
  ctx.fill();
}

/** Render the full dialogue box */
export function renderDialogueBox(
  ctx: CanvasRenderingContext2D,
  npcName: string,
  npcColor: string,
  text: string,
  charCount: number,
  isPageComplete: boolean
): void {
  drawBox(ctx);
  drawNameTab(ctx, npcName, npcColor);
  drawText(ctx, text, charCount);

  if (isPageComplete) {
    drawArrow(ctx);
  }
}

/** Reset the arrow blink timer (call when page changes) */
export function resetArrowBlink(): void {
  arrowBlinkTimer = 0;
}
