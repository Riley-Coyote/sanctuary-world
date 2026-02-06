// ── Map Transitions ──
// Fade-to-black effect for map-to-map transitions
// 8 frames fade out → callback → 8 frames fade in

import { NATIVE_WIDTH, NATIVE_HEIGHT } from '../../core/renderer.js';

const FADE_FRAMES = 8;

type TransitionPhase = 'idle' | 'fade-out' | 'hold' | 'fade-in';

let phase: TransitionPhase = 'idle';
let frameCount = 0;
let alpha = 0;
let onMidpoint: (() => void) | null = null;
let onComplete: (() => void) | null = null;

/** Start a fade-to-black transition. midpointCb fires when fully black. */
export function startTransition(
  midpointCb: () => void,
  completeCb?: () => void,
): void {
  phase = 'fade-out';
  frameCount = 0;
  alpha = 0;
  onMidpoint = midpointCb;
  onComplete = completeCb ?? null;
}

/** Update the transition state (call each tick) */
export function updateTransition(): void {
  if (phase === 'idle') return;

  frameCount++;

  if (phase === 'fade-out') {
    alpha = Math.min(1, frameCount / FADE_FRAMES);
    if (frameCount >= FADE_FRAMES) {
      phase = 'hold';
      frameCount = 0;
      // Fire midpoint callback (map switch happens here)
      if (onMidpoint) {
        onMidpoint();
        onMidpoint = null;
      }
    }
  } else if (phase === 'hold') {
    // Single frame hold at full black
    phase = 'fade-in';
    frameCount = 0;
  } else if (phase === 'fade-in') {
    alpha = Math.max(0, 1 - frameCount / FADE_FRAMES);
    if (frameCount >= FADE_FRAMES) {
      phase = 'idle';
      alpha = 0;
      if (onComplete) {
        onComplete();
        onComplete = null;
      }
    }
  }
}

/** Render the fade overlay (call after all other rendering) */
export function renderTransition(ctx: CanvasRenderingContext2D): void {
  if (phase === 'idle' || alpha <= 0) return;

  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);
}

/** Check if a transition is currently active */
export function isTransitioning(): boolean {
  return phase !== 'idle';
}
