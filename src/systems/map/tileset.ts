// ── Placeholder Tileset Generator ──
// Generates a 4-tile tileset programmatically using canvas.
// Tile indices: 0=grass, 1=path, 2=water, 3=wall

const TILE_SIZE = 16;
const TILE_COUNT = 4;

const TILE_COLORS: Record<number, string> = {
  0: '#88c070', // grass — GBA green
  1: '#d8b868', // path — sandy tan
  2: '#5090d0', // water — blue
  3: '#585858', // wall — dark gray
};

let tilesetImage: HTMLImageElement | null = null;

export function generateTileset(): HTMLImageElement {
  if (tilesetImage) return tilesetImage;

  const canvas = document.createElement('canvas');
  canvas.width = TILE_SIZE * TILE_COUNT;
  canvas.height = TILE_SIZE;
  const ctx = canvas.getContext('2d')!;

  for (let i = 0; i < TILE_COUNT; i++) {
    ctx.fillStyle = TILE_COLORS[i];
    ctx.fillRect(i * TILE_SIZE, 0, TILE_SIZE, TILE_SIZE);
  }

  // Add subtle detail to make tiles distinguishable
  // Grass: small darker tufts
  ctx.fillStyle = '#70a860';
  ctx.fillRect(3, 4, 2, 2);
  ctx.fillRect(10, 9, 2, 2);
  ctx.fillRect(6, 13, 2, 2);

  // Water: lighter wave lines
  ctx.fillStyle = '#68a8e0';
  ctx.fillRect(TILE_SIZE + 16 + 2, 5, 6, 1);
  ctx.fillRect(TILE_SIZE + 16 + 4, 10, 5, 1);

  // Wall: brick pattern
  ctx.fillStyle = '#484848';
  const wallX = TILE_SIZE * 3;
  ctx.fillRect(wallX, 7, TILE_SIZE, 1);
  ctx.fillRect(wallX + 7, 0, 1, 7);
  ctx.fillRect(wallX + 3, 8, 1, 8);
  ctx.fillRect(wallX + 11, 8, 1, 8);

  const img = new Image();
  img.src = canvas.toDataURL();
  tilesetImage = img;
  return img;
}

export { TILE_SIZE };
