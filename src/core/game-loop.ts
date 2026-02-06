// ── Fixed Timestep Game Loop ──
// Target: 60fps (16.67ms per tick)

const TICK_RATE = 1000 / 60;

let updateFn: (dt: number) => void = () => {};
let renderFn: () => void = () => {};
let lastTime = 0;
let accumulator = 0;
let running = false;

export function setUpdate(fn: (dt: number) => void): void {
  updateFn = fn;
}

export function setRender(fn: () => void): void {
  renderFn = fn;
}

function loop(timestamp: number): void {
  if (!running) return;

  const delta = timestamp - lastTime;
  lastTime = timestamp;
  accumulator += delta;

  // Prevent spiral of death: cap accumulated time
  if (accumulator > 200) accumulator = 200;

  while (accumulator >= TICK_RATE) {
    updateFn(TICK_RATE);
    accumulator -= TICK_RATE;
  }

  renderFn();
  requestAnimationFrame(loop);
}

export function startLoop(): void {
  running = true;
  lastTime = performance.now();
  accumulator = 0;
  requestAnimationFrame(loop);
}

export function stopLoop(): void {
  running = false;
}
