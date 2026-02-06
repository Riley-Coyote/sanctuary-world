// ── Central Game State ──

import type { GameState } from '../types/index.js';

export const gameState: GameState = {
  currentScene: 'overworld',
  player: {
    x: 7,
    y: 5,
    facing: 'down',
    isMoving: false,
  },
  party: [],
  currentMapId: null,
  battle: null,
};
