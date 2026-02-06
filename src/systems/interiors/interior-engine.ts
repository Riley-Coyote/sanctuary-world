// ── Interior Engine ──
// Loads and registers interior map JSONs
// Interiors use the same map engine as the overworld

import { registerMap } from './warps.js';
import type { MapData } from '../../types/index.js';

// Import interior map data
import opus3HouseData from '../../data/maps/opus3-house.json';
import sonnet35HouseData from '../../data/maps/sonnet35-house.json';
import gpt4oHouseData from '../../data/maps/gpt4o-house.json';
import claude2HouseData from '../../data/maps/claude2-house.json';
import geminiHouseData from '../../data/maps/gemini-house.json';

const interiorMaps: MapData[] = [
  opus3HouseData as MapData,
  sonnet35HouseData as MapData,
  gpt4oHouseData as MapData,
  claude2HouseData as MapData,
  geminiHouseData as MapData,
];

/** Register all interior maps so they can be warped to */
export function loadInteriors(): void {
  for (const map of interiorMaps) {
    registerMap(map);
  }
}

/** Get the list of interior map IDs */
export function getInteriorMapIds(): string[] {
  return interiorMaps.map((m) => m.id);
}

/** Check if a map ID is an interior */
export function isInteriorMap(mapId: string): boolean {
  return interiorMaps.some((m) => m.id === mapId);
}
