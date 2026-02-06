// ── Canvas Renderer ──
// Native GBA resolution: 240x160, scaled to fill viewport with nearest-neighbor

const NATIVE_WIDTH = 240;
const NATIVE_HEIGHT = 160;

let canvas: HTMLCanvasElement;
let ctx: CanvasRenderingContext2D;

export function initRenderer(): void {
  canvas = document.createElement('canvas');
  canvas.width = NATIVE_WIDTH;
  canvas.height = NATIVE_HEIGHT;
  canvas.style.imageRendering = 'pixelated';

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Failed to get 2D context');
  ctx = context;
  ctx.imageSmoothingEnabled = false;

  document.getElementById('game-container')!.appendChild(canvas);
  scaleCanvas();
  window.addEventListener('resize', scaleCanvas);
}

function scaleCanvas(): void {
  const windowW = window.innerWidth;
  const windowH = window.innerHeight;
  const scale = Math.min(
    Math.floor(windowW / NATIVE_WIDTH),
    Math.floor(windowH / NATIVE_HEIGHT)
  ) || 1;

  canvas.style.width = `${NATIVE_WIDTH * scale}px`;
  canvas.style.height = `${NATIVE_HEIGHT * scale}px`;
}

export function getContext(): CanvasRenderingContext2D {
  return ctx;
}

export function clear(): void {
  ctx.clearRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);
}

export { NATIVE_WIDTH, NATIVE_HEIGHT };
