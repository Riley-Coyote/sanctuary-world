// ── Keyboard Input Manager ──

export type GameButton = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'start';

const KEY_MAP: Record<string, GameButton> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyZ: 'a',
  KeyX: 'b',
  Enter: 'start',
};

const pressed: Set<GameButton> = new Set();
const justPressed: Set<GameButton> = new Set();
const released: Set<GameButton> = new Set();
let paused = false;

export function initInput(): void {
  window.addEventListener('keydown', (e) => {
    if (paused) return;
    const button = KEY_MAP[e.code];
    if (button && !pressed.has(button)) {
      pressed.add(button);
      justPressed.add(button);
    }
    if (button) e.preventDefault();
  });

  window.addEventListener('keyup', (e) => {
    if (paused) return;
    const button = KEY_MAP[e.code];
    if (button) {
      pressed.delete(button);
      released.add(button);
    }
  });
}

/** Pause game input (for text input overlay) */
export function pauseGameInput(): void {
  paused = true;
  pressed.clear();
  justPressed.clear();
  released.clear();
}

/** Resume game input */
export function resumeGameInput(): void {
  paused = false;
}

export function isPressed(button: GameButton): boolean {
  return pressed.has(button);
}

export function isJustPressed(button: GameButton): boolean {
  return justPressed.has(button);
}

export function isReleased(button: GameButton): boolean {
  return released.has(button);
}

/** Call at the END of each frame to reset per-frame state */
export function endFrame(): void {
  justPressed.clear();
  released.clear();
}
