// ── Placeholder Player Spritesheet Generator ──
// 64x96 PNG: 4 columns x 4 rows of 16x24 sprites
// Rows: down(0), left(1), right(2), up(3)
// Cols: stand(0), walkA(1), walkB(2), extra(3)

const SPRITE_W = 16;
const SPRITE_H = 24;
const COLS = 4;
const ROWS = 4;

let spriteImage: HTMLImageElement | null = null;

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  direction: 'down' | 'left' | 'right' | 'up',
  frame: 'stand' | 'walkA' | 'walkB'
): void {
  // Leg offset for walk animation
  const legShift = frame === 'walkA' ? -1 : frame === 'walkB' ? 1 : 0;

  // Body (blue shirt)
  ctx.fillStyle = '#4060c0';
  ctx.fillRect(ox + 3, oy + 10, 10, 8);

  // Legs (dark blue)
  ctx.fillStyle = '#303880';
  ctx.fillRect(ox + 4 + legShift, oy + 18, 3, 5);
  ctx.fillRect(ox + 9 - legShift, oy + 18, 3, 5);

  // Shoes (brown)
  ctx.fillStyle = '#805030';
  ctx.fillRect(ox + 4 + legShift, oy + 22, 3, 2);
  ctx.fillRect(ox + 9 - legShift, oy + 22, 3, 2);

  // Head (skin)
  ctx.fillStyle = '#f0c8a0';
  ctx.fillRect(ox + 4, oy + 2, 8, 8);

  // Hair/hat (white — Brendan style)
  ctx.fillStyle = '#f0f0f0';

  if (direction === 'down') {
    // Hat brim
    ctx.fillRect(ox + 3, oy + 1, 10, 3);
    ctx.fillRect(ox + 4, oy + 0, 8, 2);
    // Eyes
    ctx.fillStyle = '#202020';
    ctx.fillRect(ox + 5, oy + 5, 2, 2);
    ctx.fillRect(ox + 9, oy + 5, 2, 2);
  } else if (direction === 'up') {
    // Back of hat — more coverage
    ctx.fillRect(ox + 3, oy + 0, 10, 5);
    ctx.fillRect(ox + 4, oy + 5, 8, 2);
  } else if (direction === 'left') {
    // Hat from side
    ctx.fillRect(ox + 3, oy + 0, 8, 4);
    ctx.fillRect(ox + 2, oy + 2, 3, 2);
    // One eye
    ctx.fillStyle = '#202020';
    ctx.fillRect(ox + 5, oy + 5, 2, 2);
  } else {
    // Hat from side (right)
    ctx.fillRect(ox + 5, oy + 0, 8, 4);
    ctx.fillRect(ox + 11, oy + 2, 3, 2);
    // One eye
    ctx.fillStyle = '#202020';
    ctx.fillRect(ox + 9, oy + 5, 2, 2);
  }

  // Arm swing during walk
  ctx.fillStyle = '#f0c8a0'; // skin arms
  if (frame === 'stand') {
    ctx.fillRect(ox + 2, oy + 11, 2, 5);
    ctx.fillRect(ox + 12, oy + 11, 2, 5);
  } else if (frame === 'walkA') {
    ctx.fillRect(ox + 1, oy + 10, 2, 5);
    ctx.fillRect(ox + 13, oy + 12, 2, 5);
  } else {
    ctx.fillRect(ox + 1, oy + 12, 2, 5);
    ctx.fillRect(ox + 13, oy + 10, 2, 5);
  }
}

export function generatePlayerSprite(): HTMLImageElement {
  if (spriteImage) return spriteImage;

  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_W * COLS;
  canvas.height = SPRITE_H * ROWS;
  const ctx = canvas.getContext('2d')!;

  const directions: Array<'down' | 'left' | 'right' | 'up'> = ['down', 'left', 'right', 'up'];
  const frames: Array<'stand' | 'walkA' | 'walkB'> = ['stand', 'walkA', 'walkB'];

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < 3; col++) {
      const ox = col * SPRITE_W;
      const oy = row * SPRITE_H;
      drawCharacter(ctx, ox, oy, directions[row], frames[col]);
    }
    // Col 3 (extra) = duplicate of stand
    const ox = 3 * SPRITE_W;
    const oy = row * SPRITE_H;
    drawCharacter(ctx, ox, oy, directions[row], 'stand');
  }

  const img = new Image();
  img.src = canvas.toDataURL();
  spriteImage = img;
  return img;
}

export { SPRITE_W, SPRITE_H };
