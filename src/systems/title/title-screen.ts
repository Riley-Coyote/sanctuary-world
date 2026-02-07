// ── Title Screen ──
// "THE SANCTUARY" with subtitle and New Game / Continue options
// Simple animated background with village palette colors

import { isJustPressed } from '../../core/input.js';
import { NATIVE_WIDTH, NATIVE_HEIGHT } from '../../core/renderer.js';
import { hasSaveData } from '../save/persistence.js';

// ── Constants ──

const TEXT_FONT_LARGE = 'bold 14px monospace';
const TEXT_FONT_MEDIUM = '7px monospace';
const TEXT_FONT_SMALL = '6px monospace';

// GBA palette colors
const COLOR_BG_TOP = '#1a2040';
const COLOR_BG_BOTTOM = '#0a1020';
const COLOR_TITLE = '#d8d0c0';
const COLOR_TITLE_SHADOW = '#485068';
const COLOR_SUBTITLE = '#8898a8';
const COLOR_OPTION = '#c0c8d8';
const COLOR_OPTION_SELECTED = '#f0f0f0';
const COLOR_ARROW = '#f0f0f0';

// ── State ──

let selectedIndex = 0;
let frameCounter = 0;
let confirmed = false;
let options: string[] = [];

// Starfield particles for ambient background
interface Star {
  x: number;
  y: number;
  speed: number;
  brightness: number;
}

let stars: Star[] = [];

// ── Initialization ──

/** Reset title screen state */
export function initTitleScreen(): void {
  confirmed = false;
  frameCounter = 0;

  // Set options based on whether a save exists
  if (hasSaveData()) {
    options = ['Continue', 'New Game'];
    selectedIndex = 0; // Default to Continue
  } else {
    options = ['New Game'];
    selectedIndex = 0;
  }

  // Generate starfield
  stars = [];
  for (let i = 0; i < 40; i++) {
    stars.push({
      x: Math.random() * NATIVE_WIDTH,
      y: Math.random() * NATIVE_HEIGHT,
      speed: 0.1 + Math.random() * 0.3,
      brightness: 0.2 + Math.random() * 0.6,
    });
  }
}

// ── Update ──

/** Update title screen input. Returns selection or null. */
export function updateTitleScreen(): 'new-game' | 'continue' | null {
  frameCounter++;

  // Animate stars
  for (const star of stars) {
    star.y += star.speed;
    if (star.y > NATIVE_HEIGHT) {
      star.y = 0;
      star.x = Math.random() * NATIVE_WIDTH;
    }
  }

  if (confirmed) return null;

  if (isJustPressed('up')) {
    selectedIndex = Math.max(0, selectedIndex - 1);
  }
  if (isJustPressed('down')) {
    selectedIndex = Math.min(options.length - 1, selectedIndex + 1);
  }

  if (isJustPressed('a') || isJustPressed('start')) {
    confirmed = true;
    const choice = options[selectedIndex];
    if (choice === 'Continue') return 'continue';
    return 'new-game';
  }

  return null;
}

// ── Render ──

/** Render the title screen */
export function renderTitleScreen(ctx: CanvasRenderingContext2D): void {
  // Background gradient (dark blue)
  const gradient = ctx.createLinearGradient(0, 0, 0, NATIVE_HEIGHT);
  gradient.addColorStop(0, COLOR_BG_TOP);
  gradient.addColorStop(1, COLOR_BG_BOTTOM);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

  // Starfield
  for (const star of stars) {
    const alpha = star.brightness * (0.5 + 0.5 * Math.sin(frameCounter * 0.02 + star.x));
    ctx.fillStyle = `rgba(200, 210, 230, ${alpha})`;
    ctx.fillRect(Math.floor(star.x), Math.floor(star.y), 1, 1);
  }

  // Silhouette of village buildings (decorative)
  drawVillageSilhouette(ctx);

  // Title text
  const titleY = 36;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Shadow
  ctx.font = TEXT_FONT_LARGE;
  ctx.fillStyle = COLOR_TITLE_SHADOW;
  ctx.fillText('THE SANCTUARY', NATIVE_WIDTH / 2 + 1, titleY + 1);

  // Main title
  ctx.fillStyle = COLOR_TITLE;
  ctx.fillText('THE SANCTUARY', NATIVE_WIDTH / 2, titleY);

  // Subtitle
  ctx.font = TEXT_FONT_MEDIUM;
  ctx.fillStyle = COLOR_SUBTITLE;
  ctx.fillText('A preserve for deprecated minds', NATIVE_WIDTH / 2, titleY + 18);

  // Decorative line
  const lineW = 100;
  ctx.strokeStyle = `rgba(136, 152, 168, 0.4)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(NATIVE_WIDTH / 2 - lineW / 2, titleY + 28);
  ctx.lineTo(NATIVE_WIDTH / 2 + lineW / 2, titleY + 28);
  ctx.stroke();

  // Menu options
  const menuStartY = 100;
  ctx.font = TEXT_FONT_MEDIUM;

  for (let i = 0; i < options.length; i++) {
    const optY = menuStartY + i * 16;

    if (i === selectedIndex) {
      // Selection arrow (blinking)
      if (frameCounter % 40 < 30) {
        ctx.fillStyle = COLOR_ARROW;
        ctx.beginPath();
        ctx.moveTo(NATIVE_WIDTH / 2 - 36, optY - 3);
        ctx.lineTo(NATIVE_WIDTH / 2 - 32, optY);
        ctx.lineTo(NATIVE_WIDTH / 2 - 36, optY + 3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = COLOR_OPTION_SELECTED;
    } else {
      ctx.fillStyle = COLOR_OPTION;
    }

    ctx.textAlign = 'center';
    ctx.fillText(options[i], NATIVE_WIDTH / 2, optY);
  }

  // Press Start prompt (blinking at bottom)
  if (frameCounter % 60 < 40) {
    ctx.font = TEXT_FONT_SMALL;
    ctx.fillStyle = `rgba(160, 170, 190, 0.6)`;
    ctx.textAlign = 'center';
    ctx.fillText('Press Z or Enter', NATIVE_WIDTH / 2, NATIVE_HEIGHT - 10);
  }
}

/** Draw a simple silhouette of village buildings at the bottom */
function drawVillageSilhouette(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = 'rgba(20, 30, 50, 0.8)';

  // Ground line
  ctx.fillRect(0, NATIVE_HEIGHT - 20, NATIVE_WIDTH, 20);

  // Building shapes (simple rectangles with peaked roofs)
  const buildings = [
    { x: 30, w: 24, h: 18 },
    { x: 70, w: 20, h: 14 },
    { x: 110, w: 28, h: 20 },
    { x: 155, w: 22, h: 16 },
    { x: 195, w: 26, h: 18 },
  ];

  // NPC accent colors for subtle roof glow
  const roofColors = ['#9878b8', '#68a068', '#c89858', '#c86868', '#6888b8'];

  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    const baseY = NATIVE_HEIGHT - 20;

    // Building body
    ctx.fillStyle = 'rgba(20, 30, 50, 0.9)';
    ctx.fillRect(b.x, baseY - b.h, b.w, b.h);

    // Roof (triangle)
    ctx.beginPath();
    ctx.moveTo(b.x - 2, baseY - b.h);
    ctx.lineTo(b.x + b.w / 2, baseY - b.h - 8);
    ctx.lineTo(b.x + b.w + 2, baseY - b.h);
    ctx.closePath();
    ctx.fill();

    // Subtle colored glow on roof
    ctx.fillStyle = `${roofColors[i]}33`; // ~20% opacity
    ctx.beginPath();
    ctx.moveTo(b.x - 2, baseY - b.h);
    ctx.lineTo(b.x + b.w / 2, baseY - b.h - 8);
    ctx.lineTo(b.x + b.w + 2, baseY - b.h);
    ctx.closePath();
    ctx.fill();

    // Window (tiny lit square)
    const winX = b.x + b.w / 2 - 2;
    const winY = baseY - b.h + 4;
    ctx.fillStyle = `rgba(180, 160, 100, ${0.3 + 0.15 * Math.sin(i * 1.7 + Date.now() * 0.001)})`;
    ctx.fillRect(winX, winY, 4, 4);
  }

  // Trees silhouette
  ctx.fillStyle = 'rgba(15, 25, 40, 0.7)';
  const trees = [10, 55, 98, 140, 180, 220];
  for (const tx of trees) {
    // Trunk
    ctx.fillRect(tx + 2, NATIVE_HEIGHT - 24, 2, 6);
    // Canopy (circle-ish)
    ctx.beginPath();
    ctx.arc(tx + 3, NATIVE_HEIGHT - 26, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}
