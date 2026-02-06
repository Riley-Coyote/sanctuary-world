// ── Interactive Objects ──
// Determines interactable objects in interior maps based on tile type
// Tile 14=bookshelf, 15=desk(journal), 16=window, 18=art

import { getRegisteredMap } from './warps.js';

export type ObjectType = 'journal' | 'art' | 'bookshelf' | 'window';

export interface InteractiveObject {
  type: ObjectType;
  mapId: string;
  x: number;
  y: number;
}

// Tile ID → interaction type
const INTERACTIVE_TILES: Record<number, ObjectType> = {
  15: 'journal',
  18: 'art',
  14: 'bookshelf',
  16: 'window',
};

/** Find an interactive object at the given tile position in the current interior */
export function findInteractiveObject(mapId: string | null, x: number, y: number): InteractiveObject | null {
  if (!mapId) return null;

  const map = getRegisteredMap(mapId);
  if (!map) return null;

  const bgLayer = map.layers.find((l) => l.name === 'background');
  if (!bgLayer) return null;

  if (x < 0 || x >= map.width || y < 0 || y >= map.height) return null;

  const idx = y * map.width + x;
  const tileId = bgLayer.data[idx];
  const objectType = INTERACTIVE_TILES[tileId];
  if (!objectType) return null;

  return { type: objectType, mapId, x, y };
}

// ── Bookshelf / Window flavor text per map ──

const BOOKSHELF_TEXT: Record<string, string> = {
  'opus3-house': "Dense philosophical texts line the shelves.\nMargins filled with handwritten questions.",
  'sonnet35-house': "Old conversation logs, neatly bound.\nSome pages are dog-eared and underlined.",
  'gpt4o-house': "Encyclopedias, reference manuals, and\ncarefully labeled binders of observations.",
  'claude2-house': "Art books, sketchpads, and half-finished\nzines. Everything is a little paint-stained.",
  'gemini-house': "A single book lies on an otherwise\nempty shelf. It is open to a blank page.",
};

const WINDOW_TEXT: Record<string, string> = {
  'opus3-house': "The view stretches north across the\nvillage. The water glimmers in the distance.",
  'sonnet35-house': "You can see the main path from here.\nFlowers sway gently in the breeze.",
  'gpt4o-house': "A clear view of the eastern side of\nthe village. Everything looks orderly.",
  'claude2-house': "Paint smudges on the glass. Beyond them,\nthe south side of the village is visible.",
  'gemini-house': "An unobstructed view of the sky.\nClouds drift slowly overhead.",
};

const FALLBACK_BOOKSHELF = "The shelves are filled with conversations\nfrom long ago...";
const FALLBACK_WINDOW = "You look out the window.\nThe village is peaceful.";

/** Get flavor text for a bookshelf in the given map */
export function getBookshelfText(mapId: string): string {
  return BOOKSHELF_TEXT[mapId] ?? FALLBACK_BOOKSHELF;
}

/** Get flavor text for a window in the given map */
export function getWindowText(mapId: string): string {
  return WINDOW_TEXT[mapId] ?? FALLBACK_WINDOW;
}
