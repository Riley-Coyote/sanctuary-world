// ── Rich Tileset Renderer ──
// Draws detailed, shaded tiles with canvas calls
// Position-seeded randomness for consistent variants (no flicker)
// Tile IDs: 0=grass 1=path 2=water 3=wall 4=roof 5=door
//           6=tree-canopy 7=tree-trunk 8=tall-grass 9=flowers 10=fence

const TILE_SIZE = 16;

// ── Position-seeded hash (deterministic per world x,y) ──

function posHash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1013904223) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) & 0x7fffffff) % 100;
}

// ── Color helpers ──

function shadeColor(hex: string, factor: number): string {
  const v = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.floor(((v >> 16) & 0xff) * factor)));
  const g = Math.min(255, Math.max(0, Math.floor(((v >> 8) & 0xff) * factor)));
  const b = Math.min(255, Math.max(0, Math.floor((v & 0xff) * factor)));
  return `rgb(${r},${g},${b})`;
}

function tintColor(hex: string, factor: number): string {
  const v = parseInt(hex.slice(1), 16);
  const r = Math.floor(((v >> 16) & 0xff) + (255 - ((v >> 16) & 0xff)) * factor);
  const g = Math.floor(((v >> 8) & 0xff) + (255 - ((v >> 8) & 0xff)) * factor);
  const b = Math.floor((v & 0xff) + (255 - (v & 0xff)) * factor);
  return `rgb(${r},${g},${b})`;
}

// ── Animation state ──

let animFrame = 0;

export function tickTileAnimation(): void {
  animFrame++;
}

// ── Roof color registry ──

const roofColors = new Map<string, string>();

export function registerRoofColor(x: number, y: number, color: string): void {
  roofColors.set(`${x},${y}`, color);
}

// ── Variant data (hand-crafted pixel positions) ──

type R = [number, number, number, number];

const GRASS_TUFTS: R[][] = [
  [[2,3,2,2],[9,7,3,1],[5,12,2,2],[12,1,1,2],[0,9,2,1]],
  [[7,1,2,2],[1,6,3,1],[11,10,2,2],[4,14,2,1],[13,5,1,2]],
  [[4,4,2,1],[10,2,1,2],[1,11,2,2],[8,13,3,1],[13,8,2,1]],
  [[6,2,1,2],[2,8,2,2],[12,11,2,1],[9,5,2,2],[0,14,3,1]],
];

const GRASS_HI: [number,number][][] = [
  [[11,4],[4,10]], [[3,3],[13,13]], [[7,8],[14,3]], [[5,12],[11,1]],
];

const PATH_GRAIN: R[][] = [
  [[2,4,2,1],[8,2,1,2],[12,8,2,1],[5,11,1,2],[10,14,2,1]],
  [[6,1,2,1],[1,9,1,2],[13,5,2,1],[4,13,1,2],[9,7,2,1]],
  [[3,3,1,2],[10,1,2,1],[7,10,2,1],[1,14,1,2],[13,7,2,1]],
  [[8,4,2,1],[2,11,1,2],[12,2,2,1],[6,14,1,2],[0,7,2,1]],
];

const PATH_PEBBLE: R[][] = [
  [[5,6,2,2],[12,12,2,2]], [[3,10,2,2],[10,3,2,2]],
  [[7,13,2,2],[13,5,2,2]], [[2,4,2,2],[11,11,2,2]],
];

const PATH_HI: R[][] = [
  [[8,3,3,1],[1,12,2,1]], [[4,7,3,1],[11,1,2,1]],
  [[6,11,3,1],[0,4,2,1]], [[9,2,3,1],[3,14,2,1]],
];

// ── Tile draw functions ──

function drawGrass(c: CanvasRenderingContext2D, sx: number, sy: number, wx: number, wy: number): void {
  c.fillStyle = '#88c070';
  c.fillRect(sx, sy, 16, 16);

  const v = ((wx * 7 + wy * 13) & 3);

  // Dark tufts
  c.fillStyle = '#70a858';
  for (const [rx, ry, rw, rh] of GRASS_TUFTS[v]) c.fillRect(sx+rx, sy+ry, rw, rh);

  // Darkest accent
  c.fillStyle = '#608840';
  const ax = 3 + (posHash(wx, wy, 30) % 10);
  const ay = 3 + (posHash(wx, wy, 31) % 10);
  c.fillRect(sx+ax, sy+ay, 2, 1);

  // Bright highlights
  c.fillStyle = '#98d880';
  for (const [hx, hy] of GRASS_HI[v]) c.fillRect(sx+hx, sy+hy, 1, 1);
}

function drawPath(c: CanvasRenderingContext2D, sx: number, sy: number, wx: number, wy: number): void {
  c.fillStyle = '#d8b868';
  c.fillRect(sx, sy, 16, 16);

  const v = ((wx * 11 + wy * 5) & 3);

  // Grain texture
  c.fillStyle = '#c0a050';
  for (const [rx, ry, rw, rh] of PATH_GRAIN[v]) c.fillRect(sx+rx, sy+ry, rw, rh);

  // Pebbles
  c.fillStyle = '#a88838';
  for (const [rx, ry, rw, rh] of PATH_PEBBLE[v]) c.fillRect(sx+rx, sy+ry, rw, rh);

  // Highlight streaks
  c.fillStyle = '#e8c878';
  for (const [rx, ry, rw, rh] of PATH_HI[v]) c.fillRect(sx+rx, sy+ry, rw, rh);
}

function drawWater(c: CanvasRenderingContext2D, sx: number, sy: number, _wx: number, _wy: number): void {
  // Base
  c.fillStyle = '#5090d0';
  c.fillRect(sx, sy, 16, 16);

  // Depth patches
  c.fillStyle = '#4078b0';
  c.fillRect(sx+2, sy+3, 5, 4);
  c.fillRect(sx+9, sy+10, 4, 3);
  c.fillRect(sx+1, sy+12, 3, 2);

  // Animated wave crests (shift every 15 frames, 4-phase cycle)
  const phase = Math.floor(animFrame / 15) % 4;
  c.fillStyle = '#78b8e8';
  const wy1 = (3 + phase * 3) % 16;
  const wy2 = (10 + phase * 3) % 16;
  c.fillRect(sx + 1 + phase, sy + wy1, 6, 1);
  c.fillRect(sx + 7 - phase, sy + wy2, 5, 1);

  // Third wave
  c.fillStyle = '#68a8e0';
  const wy3 = (6 + phase * 4) % 16;
  c.fillRect(sx + 3 + (phase & 1), sy + wy3, 4, 1);

  // Sparkle (moves with animation)
  c.fillStyle = '#a0d8f8';
  const spx = (5 + phase * 3) % 14;
  const spy = (2 + phase * 4) % 14;
  c.fillRect(sx + spx, sy + spy, 1, 1);
  c.fillRect(sx + ((spx + 8) % 14), sy + ((spy + 7) % 14), 1, 1);
}

function drawWall(c: CanvasRenderingContext2D, sx: number, sy: number): void {
  // Base brick
  c.fillStyle = '#c8c0a8';
  c.fillRect(sx, sy, 16, 16);

  // Shadow at base
  c.fillStyle = '#b0a890';
  c.fillRect(sx, sy+14, 16, 2);

  // Mortar lines (horizontal)
  c.fillStyle = '#a89880';
  c.fillRect(sx, sy+4, 16, 1);
  c.fillRect(sx, sy+8, 16, 1);
  c.fillRect(sx, sy+12, 16, 1);

  // Vertical mortar (offset per row band)
  c.fillRect(sx+5, sy+1, 1, 3);
  c.fillRect(sx+11, sy+1, 1, 3);
  c.fillRect(sx+2, sy+5, 1, 3);
  c.fillRect(sx+8, sy+5, 1, 3);
  c.fillRect(sx+14, sy+5, 1, 3);
  c.fillRect(sx+5, sy+9, 1, 3);
  c.fillRect(sx+11, sy+9, 1, 3);
  c.fillRect(sx+2, sy+13, 1, 1);
  c.fillRect(sx+8, sy+13, 1, 1);

  // Highlight top edge
  c.fillStyle = '#d8d0b8';
  c.fillRect(sx, sy, 16, 1);
}

function drawRoof(c: CanvasRenderingContext2D, sx: number, sy: number, wx: number, wy: number): void {
  const color = roofColors.get(`${wx},${wy}`) || '#808080';

  // 4 shingle rows, top lighter → bottom darker
  const shades = [0.3, 0.1, -0.15, -0.3];
  for (let row = 0; row < 4; row++) {
    const rowY = sy + row * 4;
    const s = shades[row];
    c.fillStyle = s >= 0 ? tintColor(color, s) : shadeColor(color, 1 + s);
    c.fillRect(sx, rowY, 16, 4);

    // Shingle edge line
    c.fillStyle = shadeColor(color, 0.5);
    c.fillRect(sx, rowY + 3, 16, 1);

    // Vertical shingle dividers (offset per row)
    c.fillStyle = shadeColor(color, 0.65);
    if (row % 2 === 0) {
      c.fillRect(sx+5, rowY, 1, 3);
      c.fillRect(sx+11, rowY, 1, 3);
    } else {
      c.fillRect(sx+2, rowY, 1, 3);
      c.fillRect(sx+8, rowY, 1, 3);
      c.fillRect(sx+14, rowY, 1, 3);
    }
  }

  // Highlight ridge at top
  c.fillStyle = tintColor(color, 0.5);
  c.fillRect(sx, sy, 16, 1);
}

function drawDoor(c: CanvasRenderingContext2D, sx: number, sy: number): void {
  // Wall base (matches surrounding)
  c.fillStyle = '#c8c0a8';
  c.fillRect(sx, sy, 16, 16);

  // Light above door
  c.fillStyle = '#f0e8a0';
  c.fillRect(sx+6, sy+0, 4, 2);
  c.fillStyle = '#e8d880';
  c.fillRect(sx+5, sy+1, 6, 1);

  // Door frame
  c.fillStyle = '#605040';
  c.fillRect(sx+2, sy+2, 12, 14);

  // Door body
  c.fillStyle = '#8b6840';
  c.fillRect(sx+3, sy+3, 10, 12);

  // Upper panel (recessed)
  c.fillStyle = '#705830';
  c.fillRect(sx+4, sy+4, 8, 4);
  c.fillStyle = '#a08050';
  c.fillRect(sx+4, sy+4, 8, 1);

  // Lower panel
  c.fillStyle = '#705830';
  c.fillRect(sx+4, sy+10, 8, 4);
  c.fillStyle = '#a08050';
  c.fillRect(sx+4, sy+10, 8, 1);

  // Knob
  c.fillStyle = '#c0a870';
  c.fillRect(sx+11, sy+8, 2, 2);
  c.fillStyle = '#d8c090';
  c.fillRect(sx+11, sy+8, 1, 1);

  // Threshold
  c.fillStyle = '#504030';
  c.fillRect(sx+2, sy+15, 12, 1);
}

function drawTreeCanopy(c: CanvasRenderingContext2D, sx: number, sy: number, wx: number, wy: number): void {
  // Grass base (visible in corners)
  c.fillStyle = '#88c070';
  c.fillRect(sx, sy, 16, 16);

  // Dark green base shape (rounded)
  c.fillStyle = '#306028';
  c.fillRect(sx+3, sy+1, 10, 1);
  c.fillRect(sx+2, sy+2, 12, 12);
  c.fillRect(sx+1, sy+3, 14, 10);
  c.fillRect(sx+0, sy+5, 16, 6);
  c.fillRect(sx+3, sy+14, 10, 2);

  // Medium green layer
  c.fillStyle = '#488838';
  c.fillRect(sx+4, sy+2, 8, 1);
  c.fillRect(sx+3, sy+3, 10, 9);
  c.fillRect(sx+2, sy+4, 12, 7);

  // Light green highlights
  c.fillStyle = '#60a848';
  c.fillRect(sx+4, sy+3, 7, 4);
  c.fillRect(sx+3, sy+5, 3, 2);

  // Brightest spots (position-varied)
  c.fillStyle = '#78c058';
  const hx = 4 + (posHash(wx, wy, 50) % 5);
  const hy = 3 + (posHash(wx, wy, 51) % 3);
  c.fillRect(sx+hx, sy+hy, 3, 2);
  c.fillRect(sx+hx+1, sy+hy-1, 2, 1);
}

function drawTreeTrunk(c: CanvasRenderingContext2D, sx: number, sy: number, wx: number, wy: number): void {
  // Grass base
  drawGrass(c, sx, sy, wx, wy);

  // Foliage hanging from canopy above
  c.fillStyle = '#306028';
  c.fillRect(sx+1, sy+0, 14, 3);
  c.fillRect(sx+3, sy+3, 10, 1);
  c.fillRect(sx+5, sy+4, 6, 1);
  c.fillStyle = '#488838';
  c.fillRect(sx+3, sy+0, 10, 2);
  c.fillRect(sx+5, sy+2, 6, 1);

  // Ground shadow
  c.fillStyle = '#607850';
  c.fillRect(sx+3, sy+13, 10, 2);
  c.fillRect(sx+5, sy+15, 6, 1);

  // Trunk
  c.fillStyle = '#785830';
  c.fillRect(sx+6, sy+4, 4, 10);

  // Bark shadow (left side)
  c.fillStyle = '#604820';
  c.fillRect(sx+6, sy+4, 1, 10);

  // Bark highlight (right side)
  c.fillStyle = '#907040';
  c.fillRect(sx+9, sy+5, 1, 8);

  // Bark detail lines
  c.fillStyle = '#604820';
  c.fillRect(sx+7, sy+7, 2, 1);
  c.fillRect(sx+7, sy+11, 2, 1);
}

function drawTallGrass(c: CanvasRenderingContext2D, sx: number, sy: number, wx: number, wy: number): void {
  // Grass base
  drawGrass(c, sx, sy, wx, wy);

  // Dark blade shapes rising up
  c.fillStyle = '#508038';
  const bladeXs = [2, 5, 7, 10, 13];
  for (let i = 0; i < bladeXs.length; i++) {
    const bx = bladeXs[i];
    const bh = 6 + (posHash(wx, wy, 60 + i) % 4); // height 6-9
    c.fillRect(sx + bx, sy + (16 - bh), 1, bh);
  }

  // Medium blade overlay
  c.fillStyle = '#68a848';
  c.fillRect(sx+3, sy+8, 1, 6);
  c.fillRect(sx+8, sy+7, 1, 7);
  c.fillRect(sx+12, sy+9, 1, 5);

  // Bright blade tips
  c.fillStyle = '#98d880';
  for (let i = 0; i < bladeXs.length; i++) {
    const bx = bladeXs[i];
    const bh = 6 + (posHash(wx, wy, 60 + i) % 4);
    c.fillRect(sx + bx, sy + (16 - bh), 1, 1);
  }
  c.fillRect(sx+3, sy+8, 1, 1);
  c.fillRect(sx+8, sy+7, 1, 1);
}

function drawFlowers(c: CanvasRenderingContext2D, sx: number, sy: number, wx: number, wy: number): void {
  // Grass base
  drawGrass(c, sx, sy, wx, wy);

  // Flower color varies by position
  const colorIdx = (wx * 3 + wy * 7) % 3;
  const petalColors = ['#e080a0', '#e8d060', '#6898d0'];
  const petalColor = petalColors[colorIdx];

  // Stem
  c.fillStyle = '#408030';
  c.fillRect(sx+7, sy+7, 1, 5);
  c.fillRect(sx+7, sy+12, 2, 1); // leaf

  // Second stem
  c.fillStyle = '#508838';
  c.fillRect(sx+11, sy+8, 1, 4);

  // Main flower petals (cross shape)
  c.fillStyle = petalColor;
  c.fillRect(sx+6, sy+4, 3, 1); // top
  c.fillRect(sx+6, sy+6, 3, 1); // bottom
  c.fillRect(sx+5, sy+5, 1, 1); // left
  c.fillRect(sx+9, sy+5, 1, 1); // right
  c.fillRect(sx+6, sy+5, 3, 1); // center fill

  // Center dot
  c.fillStyle = '#f8f060';
  c.fillRect(sx+7, sy+5, 1, 1);

  // Second smaller flower
  c.fillStyle = petalColors[(colorIdx + 1) % 3];
  c.fillRect(sx+10, sy+6, 3, 1);
  c.fillRect(sx+11, sy+5, 1, 3);
  c.fillStyle = '#f8f060';
  c.fillRect(sx+11, sy+6, 1, 1);
}

function drawFence(c: CanvasRenderingContext2D, sx: number, sy: number, wx: number, wy: number): void {
  // Grass base
  drawGrass(c, sx, sy, wx, wy);

  // Left post
  c.fillStyle = '#8b7050';
  c.fillRect(sx+1, sy+3, 3, 10);
  c.fillStyle = '#705840';
  c.fillRect(sx+1, sy+3, 1, 10);
  c.fillStyle = '#a08860';
  c.fillRect(sx+3, sy+3, 1, 10);

  // Right post
  c.fillStyle = '#8b7050';
  c.fillRect(sx+12, sy+3, 3, 10);
  c.fillStyle = '#705840';
  c.fillRect(sx+12, sy+3, 1, 10);
  c.fillStyle = '#a08860';
  c.fillRect(sx+14, sy+3, 1, 10);

  // Post caps
  c.fillStyle = '#a08860';
  c.fillRect(sx+0, sy+2, 5, 1);
  c.fillRect(sx+11, sy+2, 5, 1);

  // Horizontal rails
  c.fillStyle = '#a08860';
  c.fillRect(sx+1, sy+5, 14, 2);
  c.fillRect(sx+1, sy+10, 14, 2);

  // Rail shadow
  c.fillStyle = '#705840';
  c.fillRect(sx+1, sy+7, 14, 1);
  c.fillRect(sx+1, sy+12, 14, 1);
}

// ── Interior tiles (11+) ──

function drawWoodFloor(c: CanvasRenderingContext2D, sx: number, sy: number, wx: number, wy: number): void {
  c.fillStyle = '#b89860';
  c.fillRect(sx, sy, 16, 16);

  // Plank lines (horizontal)
  c.fillStyle = '#a08848';
  c.fillRect(sx, sy+4, 16, 1);
  c.fillRect(sx, sy+9, 16, 1);
  c.fillRect(sx, sy+14, 16, 1);

  // Plank highlight
  c.fillStyle = '#c8a870';
  c.fillRect(sx, sy+1, 16, 1);
  c.fillRect(sx, sy+6, 16, 1);
  c.fillRect(sx, sy+11, 16, 1);

  // Wood grain (position-varied)
  c.fillStyle = '#a89050';
  const gx = 3 + (posHash(wx, wy, 70) % 8);
  c.fillRect(sx+gx, sy+2, 3, 1);
  c.fillRect(sx+((gx+5)%14), sy+7, 2, 1);
  c.fillRect(sx+((gx+9)%13), sy+12, 3, 1);

  // Knot
  if (posHash(wx, wy, 80) < 25) {
    const kx = 4 + (posHash(wx, wy, 81) % 7);
    const ky = 2 + (posHash(wx, wy, 82) % 10);
    c.fillStyle = '#907840';
    c.fillRect(sx+kx, sy+ky, 2, 2);
    c.fillStyle = '#b89860';
    c.fillRect(sx+kx, sy+ky, 1, 1);
  }
}

function drawDarkFloor(c: CanvasRenderingContext2D, sx: number, sy: number, wx: number, wy: number): void {
  c.fillStyle = '#806848';
  c.fillRect(sx, sy, 16, 16);

  c.fillStyle = '#705838';
  c.fillRect(sx, sy+4, 16, 1);
  c.fillRect(sx, sy+9, 16, 1);
  c.fillRect(sx, sy+14, 16, 1);

  c.fillStyle = '#907050';
  c.fillRect(sx, sy+1, 16, 1);
  c.fillRect(sx, sy+6, 16, 1);
  c.fillRect(sx, sy+11, 16, 1);

  c.fillStyle = '#786040';
  const gx = 2 + (posHash(wx, wy, 70) % 9);
  c.fillRect(sx+gx, sy+2, 3, 1);
  c.fillRect(sx+((gx+6)%13), sy+7, 2, 1);
}

function drawInteriorWall(c: CanvasRenderingContext2D, sx: number, sy: number): void {
  // Upper wall (cream color)
  c.fillStyle = '#e8e0c8';
  c.fillRect(sx, sy, 16, 16);

  // Subtle texture lines
  c.fillStyle = '#d8d0b8';
  c.fillRect(sx, sy+5, 16, 1);
  c.fillRect(sx, sy+10, 16, 1);

  // Top edge highlight
  c.fillStyle = '#f0e8d8';
  c.fillRect(sx, sy, 16, 1);

  // Baseboard at bottom
  c.fillStyle = '#a89068';
  c.fillRect(sx, sy+13, 16, 3);
  c.fillStyle = '#b8a078';
  c.fillRect(sx, sy+13, 16, 1);
}

function drawDoorMat(c: CanvasRenderingContext2D, sx: number, sy: number): void {
  // Wood floor base
  c.fillStyle = '#b89860';
  c.fillRect(sx, sy, 16, 16);
  c.fillStyle = '#a08848';
  c.fillRect(sx, sy+4, 16, 1);
  c.fillRect(sx, sy+9, 16, 1);
  c.fillRect(sx, sy+14, 16, 1);

  // Mat (brown/rust)
  c.fillStyle = '#a06040';
  c.fillRect(sx+2, sy+4, 12, 8);
  c.fillStyle = '#b87050';
  c.fillRect(sx+3, sy+5, 10, 6);
  // Mat border
  c.fillStyle = '#c88060';
  c.fillRect(sx+3, sy+5, 10, 1);
  c.fillRect(sx+3, sy+10, 10, 1);
  c.fillRect(sx+3, sy+5, 1, 6);
  c.fillRect(sx+12, sy+5, 1, 6);
}

function drawBookshelf(c: CanvasRenderingContext2D, sx: number, sy: number, wx: number, wy: number): void {
  // Wall behind
  c.fillStyle = '#e8e0c8';
  c.fillRect(sx, sy, 16, 16);

  // Shelf frame
  c.fillStyle = '#705030';
  c.fillRect(sx+1, sy+1, 14, 15);

  // Shelf planks
  c.fillStyle = '#886840';
  c.fillRect(sx+2, sy+5, 12, 1);
  c.fillRect(sx+2, sy+10, 12, 1);

  // Books on top shelf
  const bookColors = ['#c04040','#4080c0','#40a060','#c0a040','#8060a0','#c07050'];
  for (let i = 0; i < 4; i++) {
    const ci = (posHash(wx, wy, 90+i)) % bookColors.length;
    c.fillStyle = bookColors[ci];
    c.fillRect(sx+2+i*3, sy+2, 2, 3);
    // Spine highlight
    c.fillStyle = '#f8f0e0';
    c.fillRect(sx+2+i*3, sy+3, 2, 1);
  }

  // Books on middle shelf
  for (let i = 0; i < 3; i++) {
    const ci = (posHash(wx, wy, 95+i)) % bookColors.length;
    c.fillStyle = bookColors[ci];
    c.fillRect(sx+2+i*4, sy+6, 3, 4);
    c.fillStyle = '#f8f0e0';
    c.fillRect(sx+2+i*4, sy+8, 3, 1);
  }

  // Items on bottom shelf
  c.fillStyle = '#c8b080';
  c.fillRect(sx+3, sy+11, 4, 4);
  c.fillStyle = '#a09070';
  c.fillRect(sx+9, sy+12, 3, 3);
}

function drawDesk(c: CanvasRenderingContext2D, sx: number, sy: number): void {
  // Floor beneath
  c.fillStyle = '#b89860';
  c.fillRect(sx, sy, 16, 16);

  // Desk top
  c.fillStyle = '#886840';
  c.fillRect(sx+1, sy+3, 14, 10);

  // Top surface highlight
  c.fillStyle = '#a08050';
  c.fillRect(sx+2, sy+3, 12, 2);

  // Drawer
  c.fillStyle = '#705030';
  c.fillRect(sx+3, sy+6, 10, 5);
  c.fillStyle = '#806040';
  c.fillRect(sx+4, sy+7, 8, 3);
  // Drawer handle
  c.fillStyle = '#c0a870';
  c.fillRect(sx+7, sy+8, 2, 1);

  // Legs
  c.fillStyle = '#705030';
  c.fillRect(sx+2, sy+12, 2, 4);
  c.fillRect(sx+12, sy+12, 2, 4);
}

function drawWindow(c: CanvasRenderingContext2D, sx: number, sy: number): void {
  // Wall behind
  c.fillStyle = '#e8e0c8';
  c.fillRect(sx, sy, 16, 16);

  // Window frame
  c.fillStyle = '#a08860';
  c.fillRect(sx+2, sy+1, 12, 12);

  // Glass (light blue - sky)
  c.fillStyle = '#90c8e8';
  c.fillRect(sx+3, sy+2, 10, 10);

  // Cross bars
  c.fillStyle = '#a08860';
  c.fillRect(sx+3, sy+6, 10, 1);
  c.fillRect(sx+7, sy+2, 1, 10);

  // Sky highlight
  c.fillStyle = '#b0d8f0';
  c.fillRect(sx+4, sy+3, 3, 3);

  // Curtain edges
  c.fillStyle = '#d0c0a0';
  c.fillRect(sx+2, sy+1, 1, 12);
  c.fillRect(sx+13, sy+1, 1, 12);

  // Sill
  c.fillStyle = '#b8a070';
  c.fillRect(sx+1, sy+13, 14, 2);

  // Baseboard
  c.fillStyle = '#a89068';
  c.fillRect(sx, sy+15, 16, 1);
}

function drawRug(c: CanvasRenderingContext2D, sx: number, sy: number, wx: number, wy: number): void {
  // Floor base
  drawWoodFloor(c, sx, sy, wx, wy);

  // Rug colors vary by position
  const rugIdx = (wx * 5 + wy * 3) % 4;
  const rugColors = ['#a06060', '#6080a0', '#80a060', '#a08060'];
  const rugColor = rugColors[rugIdx];

  // Rug body
  c.fillStyle = rugColor;
  c.fillRect(sx+1, sy+1, 14, 14);

  // Rug border (darker)
  c.fillStyle = shadeColor(rugColor, 0.7);
  c.fillRect(sx+1, sy+1, 14, 1);
  c.fillRect(sx+1, sy+14, 14, 1);
  c.fillRect(sx+1, sy+1, 1, 14);
  c.fillRect(sx+14, sy+1, 1, 14);

  // Inner pattern
  c.fillStyle = tintColor(rugColor, 0.3);
  c.fillRect(sx+3, sy+3, 10, 10);
  c.fillStyle = shadeColor(rugColor, 0.8);
  c.fillRect(sx+5, sy+5, 6, 6);
  c.fillStyle = tintColor(rugColor, 0.2);
  c.fillRect(sx+6, sy+6, 4, 4);
}

function drawEasel(c: CanvasRenderingContext2D, sx: number, sy: number): void {
  // Wall behind
  c.fillStyle = '#e8e0c8';
  c.fillRect(sx, sy, 16, 16);

  // Art frame on wall
  c.fillStyle = '#806040';
  c.fillRect(sx+2, sy+1, 12, 10);

  // Canvas/art
  c.fillStyle = '#f0e8d0';
  c.fillRect(sx+3, sy+2, 10, 8);

  // Abstract art (colored shapes)
  c.fillStyle = '#c06060';
  c.fillRect(sx+4, sy+3, 4, 3);
  c.fillStyle = '#6080c0';
  c.fillRect(sx+7, sy+5, 4, 4);
  c.fillStyle = '#60a060';
  c.fillRect(sx+5, sy+7, 3, 2);

  // Baseboard
  c.fillStyle = '#a89068';
  c.fillRect(sx, sy+13, 16, 3);
  c.fillStyle = '#b8a078';
  c.fillRect(sx, sy+13, 16, 1);
}

function drawPlant(c: CanvasRenderingContext2D, sx: number, sy: number): void {
  // Floor base
  c.fillStyle = '#b89860';
  c.fillRect(sx, sy, 16, 16);
  c.fillStyle = '#a08848';
  c.fillRect(sx, sy+9, 16, 1);
  c.fillRect(sx, sy+14, 16, 1);

  // Pot
  c.fillStyle = '#b06838';
  c.fillRect(sx+4, sy+10, 8, 5);
  c.fillStyle = '#c07840';
  c.fillRect(sx+3, sy+9, 10, 2);
  c.fillRect(sx+5, sy+14, 6, 2);
  // Pot rim
  c.fillStyle = '#d08850';
  c.fillRect(sx+3, sy+9, 10, 1);

  // Leaves
  c.fillStyle = '#408030';
  c.fillRect(sx+6, sy+5, 4, 4);
  c.fillRect(sx+4, sy+3, 3, 3);
  c.fillRect(sx+9, sy+3, 3, 3);
  c.fillRect(sx+7, sy+1, 2, 3);
  // Light green
  c.fillStyle = '#60a048';
  c.fillRect(sx+5, sy+4, 2, 2);
  c.fillRect(sx+9, sy+4, 2, 2);
  c.fillRect(sx+7, sy+2, 2, 2);
  // Bright highlight
  c.fillStyle = '#78b858';
  c.fillRect(sx+6, sy+3, 1, 1);
  c.fillRect(sx+10, sy+3, 1, 1);
}

function drawCabinet(c: CanvasRenderingContext2D, sx: number, sy: number): void {
  // Wall behind
  c.fillStyle = '#e8e0c8';
  c.fillRect(sx, sy, 16, 16);

  // Cabinet body
  c.fillStyle = '#909090';
  c.fillRect(sx+2, sy+2, 12, 14);

  // Top drawer
  c.fillStyle = '#a0a0a0';
  c.fillRect(sx+3, sy+3, 10, 4);
  c.fillStyle = '#c0c0c0';
  c.fillRect(sx+6, sy+4, 4, 1);

  // Middle drawer
  c.fillStyle = '#a0a0a0';
  c.fillRect(sx+3, sy+8, 10, 4);
  c.fillStyle = '#c0c0c0';
  c.fillRect(sx+6, sy+9, 4, 1);

  // Bottom part
  c.fillStyle = '#808080';
  c.fillRect(sx+3, sy+13, 10, 2);

  // Side shadow
  c.fillStyle = '#787878';
  c.fillRect(sx+2, sy+2, 1, 14);
}

// ── Main draw function ──

export function drawTile(
  ctx: CanvasRenderingContext2D,
  tileId: number,
  screenX: number,
  screenY: number,
  worldX: number,
  worldY: number,
): void {
  switch (tileId) {
    case 0: drawGrass(ctx, screenX, screenY, worldX, worldY); break;
    case 1: drawPath(ctx, screenX, screenY, worldX, worldY); break;
    case 2: drawWater(ctx, screenX, screenY, worldX, worldY); break;
    case 3: drawWall(ctx, screenX, screenY); break;
    case 4: drawRoof(ctx, screenX, screenY, worldX, worldY); break;
    case 5: drawDoor(ctx, screenX, screenY); break;
    case 6: drawTreeCanopy(ctx, screenX, screenY, worldX, worldY); break;
    case 7: drawTreeTrunk(ctx, screenX, screenY, worldX, worldY); break;
    case 8: drawTallGrass(ctx, screenX, screenY, worldX, worldY); break;
    case 9: drawFlowers(ctx, screenX, screenY, worldX, worldY); break;
    case 10: drawFence(ctx, screenX, screenY, worldX, worldY); break;
    // Interior tiles
    case 11: drawWoodFloor(ctx, screenX, screenY, worldX, worldY); break;
    case 12: drawInteriorWall(ctx, screenX, screenY); break;
    case 13: drawDoorMat(ctx, screenX, screenY); break;
    case 14: drawBookshelf(ctx, screenX, screenY, worldX, worldY); break;
    case 15: drawDesk(ctx, screenX, screenY); break;
    case 16: drawWindow(ctx, screenX, screenY); break;
    case 17: drawRug(ctx, screenX, screenY, worldX, worldY); break;
    case 18: drawEasel(ctx, screenX, screenY); break;
    case 19: drawPlant(ctx, screenX, screenY); break;
    case 20: drawCabinet(ctx, screenX, screenY); break;
    case 21: drawDarkFloor(ctx, screenX, screenY, worldX, worldY); break;
    default: {
      ctx.fillStyle = '#ff00ff';
      ctx.fillRect(screenX, screenY, 16, 16);
    }
  }
}

export { TILE_SIZE };
