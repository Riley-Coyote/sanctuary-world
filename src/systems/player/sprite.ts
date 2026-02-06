// ── Detailed Player Spritesheet Generator ──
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
  const legShift = frame === 'walkA' ? -1 : frame === 'walkB' ? 1 : 0;

  // ── Shadow ellipse on ground ──
  ctx.fillStyle = '#507048';
  ctx.fillRect(ox + 4, oy + 22, 8, 2);
  ctx.fillRect(ox + 3, oy + 23, 10, 1);

  // ── Shoes ──
  ctx.fillStyle = '#704828';
  ctx.fillRect(ox + 4 + legShift, oy + 21, 3, 2);
  ctx.fillRect(ox + 9 - legShift, oy + 21, 3, 2);
  // Sole highlight
  ctx.fillStyle = '#885838';
  ctx.fillRect(ox + 4 + legShift, oy + 21, 3, 1);
  ctx.fillRect(ox + 9 - legShift, oy + 21, 3, 1);

  // ── Legs (dark blue pants) ──
  ctx.fillStyle = '#303880';
  ctx.fillRect(ox + 4 + legShift, oy + 17, 3, 4);
  ctx.fillRect(ox + 9 - legShift, oy + 17, 3, 4);
  // Knee highlight
  ctx.fillStyle = '#384890';
  ctx.fillRect(ox + 5 + legShift, oy + 17, 1, 2);
  ctx.fillRect(ox + 10 - legShift, oy + 17, 1, 2);

  // ── Body (blue shirt) ──
  ctx.fillStyle = '#4060c0';
  ctx.fillRect(ox + 3, oy + 10, 10, 7);
  // Shirt shadow (sides)
  ctx.fillStyle = '#3050a0';
  ctx.fillRect(ox + 3, oy + 10, 1, 7);
  ctx.fillRect(ox + 12, oy + 10, 1, 7);
  // Shirt highlight (center)
  ctx.fillStyle = '#5078d0';
  ctx.fillRect(ox + 6, oy + 11, 4, 4);
  // Collar
  ctx.fillStyle = '#f0f0f0';
  ctx.fillRect(ox + 5, oy + 10, 6, 1);

  // ── Arms ──
  if (frame === 'stand') {
    // Skin upper arm
    ctx.fillStyle = '#f0c8a0';
    ctx.fillRect(ox + 2, oy + 11, 2, 3);
    ctx.fillRect(ox + 12, oy + 11, 2, 3);
    // Shirt sleeve over arm
    ctx.fillStyle = '#4060c0';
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
    ctx.fillStyle = '#4060c0';
    ctx.fillRect(ox + 1, oy + 10, 2, 1);
    ctx.fillRect(ox + 13, oy + 12, 2, 1);
  } else {
    ctx.fillStyle = '#f0c8a0';
    ctx.fillRect(ox + 1, oy + 12, 2, 4);
    ctx.fillRect(ox + 13, oy + 10, 2, 4);
    ctx.fillStyle = '#4060c0';
    ctx.fillRect(ox + 1, oy + 12, 2, 1);
    ctx.fillRect(ox + 13, oy + 10, 2, 1);
  }

  // ── Head (skin) ──
  ctx.fillStyle = '#f0c8a0';
  ctx.fillRect(ox + 4, oy + 2, 8, 8);
  // Skin shadow (sides of face)
  ctx.fillStyle = '#d8b090';
  ctx.fillRect(ox + 4, oy + 4, 1, 4);
  ctx.fillRect(ox + 11, oy + 4, 1, 4);

  // ── Hair/hat (white — Brendan-style) ──
  if (direction === 'down') {
    // Hat top
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(ox + 4, oy + 0, 8, 2);
    ctx.fillRect(ox + 3, oy + 1, 10, 2);
    // Hat brim
    ctx.fillStyle = '#d0d0d0';
    ctx.fillRect(ox + 3, oy + 3, 10, 1);
    // Hair sides
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(ox + 3, oy + 2, 1, 2);
    ctx.fillRect(ox + 12, oy + 2, 1, 2);
    // Eyes
    ctx.fillStyle = '#202020';
    ctx.fillRect(ox + 5, oy + 5, 2, 2);
    ctx.fillRect(ox + 9, oy + 5, 2, 2);
    // Eye highlights
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 5, oy + 5, 1, 1);
    ctx.fillRect(ox + 9, oy + 5, 1, 1);
    // Mouth hint
    ctx.fillStyle = '#d8a880';
    ctx.fillRect(ox + 7, oy + 8, 2, 1);
  } else if (direction === 'up') {
    // Back of hat (full coverage)
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(ox + 4, oy + 0, 8, 2);
    ctx.fillRect(ox + 3, oy + 1, 10, 4);
    ctx.fillRect(ox + 4, oy + 5, 8, 2);
    // Hat band
    ctx.fillStyle = '#d0d0d0';
    ctx.fillRect(ox + 3, oy + 4, 10, 1);
    // Hair peeking out bottom
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(ox + 4, oy + 7, 8, 1);
  } else if (direction === 'left') {
    // Hat from left side
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(ox + 3, oy + 0, 8, 4);
    ctx.fillRect(ox + 2, oy + 2, 3, 2);
    // Hat shadow
    ctx.fillStyle = '#d0d0d0';
    ctx.fillRect(ox + 3, oy + 3, 8, 1);
    // Eye
    ctx.fillStyle = '#202020';
    ctx.fillRect(ox + 5, oy + 5, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 5, oy + 5, 1, 1);
    // Nose hint
    ctx.fillStyle = '#d8b090';
    ctx.fillRect(ox + 4, oy + 6, 1, 1);
  } else {
    // Hat from right side
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(ox + 5, oy + 0, 8, 4);
    ctx.fillRect(ox + 11, oy + 2, 3, 2);
    // Hat shadow
    ctx.fillStyle = '#d0d0d0';
    ctx.fillRect(ox + 5, oy + 3, 8, 1);
    // Eye
    ctx.fillStyle = '#202020';
    ctx.fillRect(ox + 9, oy + 5, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 9, oy + 5, 1, 1);
    // Nose hint
    ctx.fillStyle = '#d8b090';
    ctx.fillRect(ox + 11, oy + 6, 1, 1);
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
