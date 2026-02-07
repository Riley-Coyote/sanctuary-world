// ── NPC Sprite Rendering ──
// Generates detailed colored NPC sprites and renders them with name labels

import type { NpcState, Direction } from '../../types/index.js';
import { getNpcs, getNpcPixelX, getNpcPixelY, NPC_STEP_FRAMES } from './npc-engine.js';
import { getCameraX, getCameraY } from '../map/map-engine.js';
import { isNpcOnline } from '../llm/llm-router.js';

// Speech bubble animation counter
let speechBubbleTimer = 0;

const SPRITE_W = 16;
const SPRITE_H = 24;
const TILE_SIZE = 16;

// Cache generated sprite images per NPC color
const spriteCache = new Map<string, HTMLImageElement>();

const DIR_ROW: Record<Direction, number> = {
  down: 0,
  left: 1,
  right: 2,
  up: 3,
};

/** Parse hex color to RGB */
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const val = parseInt(hex.slice(1), 16);
  return { r: (val >> 16) & 0xff, g: (val >> 8) & 0xff, b: val & 0xff };
}

/** Darken a color by a factor */
function darken(hex: string, factor: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgb(${Math.floor(r * factor)},${Math.floor(g * factor)},${Math.floor(b * factor)})`;
}

/** Lighten a color toward white */
function lighten(hex: string, factor: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgb(${Math.floor(r + (255 - r) * factor)},${Math.floor(g + (255 - g) * factor)},${Math.floor(b + (255 - b) * factor)})`;
}

/** Draw a detailed NPC character frame */
function drawNpcCharacter(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  color: string,
  direction: Direction,
  frame: 'stand' | 'walkA' | 'walkB'
): void {
  const legShift = frame === 'walkA' ? -1 : frame === 'walkB' ? 1 : 0;

  // ── Shadow ellipse on ground ──
  ctx.fillStyle = '#507048';
  ctx.fillRect(ox + 4, oy + 22, 8, 2);
  ctx.fillRect(ox + 3, oy + 23, 10, 1);

  // ── Shoes ──
  ctx.fillStyle = darken(color, 0.3);
  ctx.fillRect(ox + 4 + legShift, oy + 21, 3, 2);
  ctx.fillRect(ox + 9 - legShift, oy + 21, 3, 2);
  // Shoe highlight
  ctx.fillStyle = darken(color, 0.4);
  ctx.fillRect(ox + 4 + legShift, oy + 21, 3, 1);
  ctx.fillRect(ox + 9 - legShift, oy + 21, 3, 1);

  // ── Legs (darker accent pants) ──
  ctx.fillStyle = darken(color, 0.55);
  ctx.fillRect(ox + 4 + legShift, oy + 17, 3, 4);
  ctx.fillRect(ox + 9 - legShift, oy + 17, 3, 4);
  // Knee highlight
  ctx.fillStyle = darken(color, 0.65);
  ctx.fillRect(ox + 5 + legShift, oy + 17, 1, 2);
  ctx.fillRect(ox + 10 - legShift, oy + 17, 1, 2);

  // ── Body (accent color outfit) ──
  ctx.fillStyle = color;
  ctx.fillRect(ox + 3, oy + 10, 10, 7);
  // Outfit shadow (sides)
  ctx.fillStyle = darken(color, 0.75);
  ctx.fillRect(ox + 3, oy + 10, 1, 7);
  ctx.fillRect(ox + 12, oy + 10, 1, 7);
  // Outfit highlight (center)
  ctx.fillStyle = lighten(color, 0.2);
  ctx.fillRect(ox + 6, oy + 11, 4, 4);
  // Collar/neckline
  ctx.fillStyle = lighten(color, 0.5);
  ctx.fillRect(ox + 5, oy + 10, 6, 1);

  // ── Arms ──
  if (frame === 'stand') {
    ctx.fillStyle = '#f0c8a0';
    ctx.fillRect(ox + 2, oy + 11, 2, 3);
    ctx.fillRect(ox + 12, oy + 11, 2, 3);
    // Sleeve
    ctx.fillStyle = color;
    ctx.fillRect(ox + 2, oy + 10, 2, 2);
    ctx.fillRect(ox + 12, oy + 10, 2, 2);
    // Arm shadow
    ctx.fillStyle = '#d8b090';
    ctx.fillRect(ox + 2, oy + 13, 1, 1);
    ctx.fillRect(ox + 13, oy + 13, 1, 1);
  } else if (frame === 'walkA') {
    ctx.fillStyle = '#f0c8a0';
    ctx.fillRect(ox + 1, oy + 10, 2, 4);
    ctx.fillRect(ox + 13, oy + 12, 2, 4);
    ctx.fillStyle = color;
    ctx.fillRect(ox + 1, oy + 10, 2, 1);
    ctx.fillRect(ox + 13, oy + 12, 2, 1);
  } else {
    ctx.fillStyle = '#f0c8a0';
    ctx.fillRect(ox + 1, oy + 12, 2, 4);
    ctx.fillRect(ox + 13, oy + 10, 2, 4);
    ctx.fillStyle = color;
    ctx.fillRect(ox + 1, oy + 12, 2, 1);
    ctx.fillRect(ox + 13, oy + 10, 2, 1);
  }

  // ── Head (skin) ──
  ctx.fillStyle = '#f0c8a0';
  ctx.fillRect(ox + 4, oy + 2, 8, 8);
  // Skin shadow (sides)
  ctx.fillStyle = '#d8b090';
  ctx.fillRect(ox + 4, oy + 4, 1, 4);
  ctx.fillRect(ox + 11, oy + 4, 1, 4);

  // ── Hair (lighter accent color, NPC-distinguishing) ──
  const hairBase = lighten(color, 0.35);
  const hairDark = lighten(color, 0.15);
  const hairLight = lighten(color, 0.55);

  if (direction === 'down') {
    ctx.fillStyle = hairBase;
    ctx.fillRect(ox + 4, oy + 0, 8, 2);
    ctx.fillRect(ox + 3, oy + 1, 10, 2);
    ctx.fillStyle = hairDark;
    ctx.fillRect(ox + 3, oy + 3, 10, 1);
    ctx.fillStyle = hairLight;
    ctx.fillRect(ox + 5, oy + 0, 6, 1);
    // Eyes
    ctx.fillStyle = '#202020';
    ctx.fillRect(ox + 5, oy + 5, 2, 2);
    ctx.fillRect(ox + 9, oy + 5, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 5, oy + 5, 1, 1);
    ctx.fillRect(ox + 9, oy + 5, 1, 1);
    // Mouth hint
    ctx.fillStyle = '#d8a880';
    ctx.fillRect(ox + 7, oy + 8, 2, 1);
  } else if (direction === 'up') {
    ctx.fillStyle = hairBase;
    ctx.fillRect(ox + 4, oy + 0, 8, 2);
    ctx.fillRect(ox + 3, oy + 1, 10, 5);
    ctx.fillRect(ox + 4, oy + 5, 8, 2);
    ctx.fillStyle = hairDark;
    ctx.fillRect(ox + 3, oy + 4, 10, 1);
    ctx.fillStyle = hairLight;
    ctx.fillRect(ox + 5, oy + 0, 6, 1);
    ctx.fillRect(ox + 5, oy + 2, 6, 1);
  } else if (direction === 'left') {
    ctx.fillStyle = hairBase;
    ctx.fillRect(ox + 3, oy + 0, 8, 4);
    ctx.fillRect(ox + 2, oy + 2, 3, 2);
    ctx.fillStyle = hairDark;
    ctx.fillRect(ox + 3, oy + 3, 8, 1);
    ctx.fillStyle = hairLight;
    ctx.fillRect(ox + 4, oy + 0, 6, 1);
    // Eye
    ctx.fillStyle = '#202020';
    ctx.fillRect(ox + 5, oy + 5, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 5, oy + 5, 1, 1);
    ctx.fillStyle = '#d8b090';
    ctx.fillRect(ox + 4, oy + 6, 1, 1);
  } else {
    ctx.fillStyle = hairBase;
    ctx.fillRect(ox + 5, oy + 0, 8, 4);
    ctx.fillRect(ox + 11, oy + 2, 3, 2);
    ctx.fillStyle = hairDark;
    ctx.fillRect(ox + 5, oy + 3, 8, 1);
    ctx.fillStyle = hairLight;
    ctx.fillRect(ox + 6, oy + 0, 6, 1);
    // Eye
    ctx.fillStyle = '#202020';
    ctx.fillRect(ox + 9, oy + 5, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 9, oy + 5, 1, 1);
    ctx.fillStyle = '#d8b090';
    ctx.fillRect(ox + 11, oy + 6, 1, 1);
  }
}

/** Generate a spritesheet for an NPC with the given accent color */
function generateNpcSprite(color: string): HTMLImageElement {
  const cached = spriteCache.get(color);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_W * 4;
  canvas.height = SPRITE_H * 4;
  const ctx = canvas.getContext('2d')!;

  const directions: Direction[] = ['down', 'left', 'right', 'up'];
  const frames: Array<'stand' | 'walkA' | 'walkB'> = ['stand', 'walkA', 'walkB'];

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      drawNpcCharacter(ctx, col * SPRITE_W, row * SPRITE_H, color, directions[row], frames[col]);
    }
    // Col 3 = stand duplicate
    drawNpcCharacter(ctx, 3 * SPRITE_W, row * SPRITE_H, color, directions[row], 'stand');
  }

  const img = new Image();
  img.src = canvas.toDataURL();
  spriteCache.set(color, img);
  return img;
}

/** Get walk animation frame column for an NPC */
function getNpcFrameCol(npc: NpcState): number {
  if (!npc.isMoving) return 0;
  const half = Math.floor(NPC_STEP_FRAMES / 2);
  const inFirstHalf = npc.moveProgress < half;
  if (npc.stepCount % 2 === 0) {
    return inFirstHalf ? 1 : 2;
  } else {
    return inFirstHalf ? 2 : 1;
  }
}

/** Draw outlined pixel text (white text with dark outline) */
function drawLabel(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number): void {
  ctx.font = '5px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';

  // Dark outline (1px in 4 directions)
  ctx.fillStyle = '#181818';
  ctx.fillText(text, cx - 1, y);
  ctx.fillText(text, cx + 1, y);
  ctx.fillText(text, cx, y - 1);
  ctx.fillText(text, cx, y + 1);

  // White text
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, cx, y);
}

/** Draw a small speech bubble icon above an NPC */
function drawSpeechBubble(ctx: CanvasRenderingContext2D, cx: number, y: number): void {
  // Animated bob
  const bob = Math.sin(speechBubbleTimer * 0.08) * 1.5;
  const by = y + bob;

  // Bubble body (rounded white rectangle)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 5, by - 8, 10, 6);
  // Rounded corners
  ctx.fillRect(cx - 4, by - 9, 8, 8);

  // Bubble tail
  ctx.fillRect(cx - 2, by - 2, 2, 2);
  ctx.fillRect(cx - 1, by, 1, 1);

  // Three dots inside (animated)
  const dotPhase = Math.floor(speechBubbleTimer / 12) % 3;
  for (let i = 0; i < 3; i++) {
    const alpha = (i === dotPhase) ? 1.0 : 0.4;
    ctx.fillStyle = `rgba(80, 80, 120, ${alpha})`;
    ctx.fillRect(cx - 3 + i * 3, by - 6, 2, 2);
  }
}

/** Render all NPCs on screen */
export function renderNpcs(ctx: CanvasRenderingContext2D): void {
  const camX = getCameraX();
  const camY = getCameraY();
  speechBubbleTimer++;

  for (const npc of getNpcs()) {
    const sprite = generateNpcSprite(npc.color);
    const row = DIR_ROW[npc.facing];
    const col = getNpcFrameCol(npc);

    const sx = col * SPRITE_W;
    const sy = row * SPRITE_H;

    const worldX = getNpcPixelX(npc);
    const worldY = getNpcPixelY(npc);

    // Screen position (feet aligned to tile)
    const screenX = worldX - camX;
    const screenY = worldY - camY - (SPRITE_H - TILE_SIZE);

    // Only render if on screen
    if (screenX > -SPRITE_W && screenX < 240 + SPRITE_W &&
        screenY > -SPRITE_H && screenY < 160 + SPRITE_H) {
      ctx.drawImage(
        sprite,
        sx, sy, SPRITE_W, SPRITE_H,
        screenX, screenY, SPRITE_W, SPRITE_H
      );

      // Name label above sprite
      drawLabel(ctx, npc.name, screenX + SPRITE_W / 2, screenY - 1);

      // Speech bubble for NPCs in conversation
      if (npc.inConversation) {
        drawSpeechBubble(ctx, screenX + SPRITE_W / 2, screenY - 8);
      } else {
        // Online/offline status dot above name
        ctx.font = '5px monospace';
        const dotX = screenX + SPRITE_W / 2 + ctx.measureText(npc.name).width / 2 + 3;
        const dotY = screenY - 5;
        ctx.fillStyle = isNpcOnline(npc.id) ? '#40c040' : '#808080';
        ctx.fillRect(dotX, dotY, 3, 3);
      }
    }
  }
}
