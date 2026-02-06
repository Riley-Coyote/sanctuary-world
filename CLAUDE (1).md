# Pokémon Sapphire Clone — Project Guide

## Overview
A faithful fan recreation of Pokémon Ruby/Sapphire (Gen III) built as a browser-playable game using HTML5 Canvas and TypeScript. This is a learning/fan project — not for commercial distribution.

## Tech Stack
- **Language:** TypeScript (strict mode)
- **Rendering:** HTML5 Canvas 2D (no framework — raw canvas for GBA-authentic control)
- **Build:** Vite (fast HMR, native TS support)
- **Resolution:** 240×160 native (GBA resolution), scaled up with nearest-neighbor interpolation
- **Target FPS:** 60fps
- **Audio:** Web Audio API (chiptune-style)

## Architecture Principles

### Module Boundaries
Every system is a self-contained module in `src/systems/`. Modules communicate through:
1. A shared `GameState` object (read)
2. An event bus for cross-system signals (write)
3. Never import directly between peer systems — go through interfaces

### File Structure
```
src/
├── main.ts                  # Entry point, game loop
├── core/
│   ├── game-loop.ts         # Fixed timestep loop (16.67ms tick)
│   ├── state.ts             # Central GameState type & initial state
│   ├── events.ts            # Typed event bus
│   ├── input.ts             # Keyboard/touch input manager
│   └── renderer.ts          # Canvas setup, scaling, layer compositing
├── systems/
│   ├── map/
│   │   ├── map-engine.ts    # Tile rendering, camera, scrolling
│   │   ├── collision.ts     # Grid-based collision detection
│   │   └── transitions.ts   # Map-to-map transitions with fade
│   ├── player/
│   │   ├── movement.ts      # Grid-locked 4-directional movement
│   │   ├── animations.ts    # Walk cycle sprite animation
│   │   └── interactions.ts  # A-button interact with facing tile
│   ├── npc/
│   │   ├── npc-engine.ts    # NPC placement, pathing, line-of-sight
│   │   └── dialogue.ts      # Text box system with typewriter effect
│   ├── battle/
│   │   ├── engine.ts        # Battle state machine
│   │   ├── damage.ts        # Gen III damage formula
│   │   ├── types.ts         # Type effectiveness chart
│   │   ├── ai.ts            # Trainer/wild AI move selection
│   │   └── ui.ts            # Battle scene rendering
│   ├── pokemon/
│   │   ├── party.ts         # Party management (6 max)
│   │   ├── stats.ts         # Stat calculation (base, IV, EV, nature)
│   │   ├── moves.ts         # Move execution, PP, effects
│   │   └── evolution.ts     # Evolution conditions & triggers
│   ├── inventory/
│   │   ├── bag.ts           # Item storage with pockets
│   │   └── effects.ts       # Item use effects (heal, catch, etc.)
│   ├── overworld/
│   │   ├── encounters.ts    # Wild encounter tables & rate
│   │   ├── weather.ts       # Rain, sun, sandstorm effects
│   │   └── time.ts          # In-game clock (if implementing)
│   └── save/
│       └── save-load.ts     # LocalStorage serialization
├── data/
│   ├── pokemon.json         # Pokédex: stats, types, learnsets
│   ├── moves.json           # Move data: power, accuracy, type, effect
│   ├── maps/                # Map JSONs (tile layers, encounters, NPCs)
│   ├── trainers.json        # Trainer rosters & AI types
│   ├── items.json           # Item definitions
│   └── type-chart.json      # 18×18 type effectiveness matrix
├── assets/
│   ├── tilesets/            # .png tilesets (16×16 tiles)
│   ├── sprites/             # Character & Pokémon sprites
│   ├── ui/                  # Menu frames, HP bars, text boxes
│   └── audio/               # Music & SFX
└── types/
    └── index.ts             # Shared type definitions
```

### Naming Conventions
- Files: `kebab-case.ts`
- Types/Interfaces: `PascalCase`
- Functions: `camelCase`
- Constants: `UPPER_SNAKE_CASE`
- Game data keys: `kebab-case` in JSON, mapped to camelCase in code

### Key Data Types
```typescript
interface Pokemon {
  speciesId: string;
  nickname: string | null;
  level: number;
  currentHp: number;
  stats: Stats;          // calculated from base + IV + EV + nature
  ivs: Stats;
  evs: Stats;
  nature: Nature;
  moves: Move[];         // max 4
  ability: string;
  status: StatusCondition | null;
  experience: number;
}

interface Stats {
  hp: number;
  attack: number;
  defense: number;
  spAttack: number;
  spDefense: number;
  speed: number;
}

interface Move {
  id: string;
  currentPp: number;
  maxPp: number;
}

interface MapData {
  id: string;
  name: string;
  width: number;          // in tiles
  height: number;
  layers: TileLayer[];    // background, foreground, collision
  encounters: EncounterTable | null;
  npcs: NpcPlacement[];
  warps: WarpPoint[];     // connections to other maps
}

interface BattleState {
  phase: 'intro' | 'choose-action' | 'choose-move' | 'choose-target' |
         'execute' | 'check-faint' | 'switch' | 'victory' | 'defeat' | 'run' | 'catch';
  playerPokemon: Pokemon;
  opponentPokemon: Pokemon;
  isWild: boolean;
  turnQueue: BattleAction[];
  weather: Weather | null;
}

type GameScene = 'overworld' | 'battle' | 'menu' | 'dialogue' | 'title';
```

### Gen III Damage Formula
```
damage = ((((2 * level / 5 + 2) * power * A / D) / 50) + 2)
         * STAB * typeEffectiveness * random(0.85..1.0)
```
Where A/D are attack/defense or spAttack/spDefense depending on move category.

## Rendering Rules
- All pixel art uses nearest-neighbor scaling (CSS `image-rendering: pixelated`)
- Native 240×160 canvas, scaled to fill viewport preserving aspect ratio
- Tile size: 16×16 pixels
- Player sprite: 16×24 pixels (standard GBA overworld proportions)
- Battle sprites: 64×64 front, 64×64 back (can vary)
- Text renders character-by-character at ~30 chars/sec in dialogue boxes
- Screen transitions use fade-to-black (8 frames out, 8 frames in)

## Build Order (follow this sequence)
1. ✅ Core: game loop, canvas, input, state management
2. Map engine: tileset loading, tile rendering, camera
3. Player: grid movement, collision, sprite animation
4. NPCs: placement, facing, dialogue trigger
5. Dialogue: text box, typewriter text, choice menus
6. Battle engine: state machine, damage calc, basic UI
7. Pokémon data: species, stats, moves, party
8. Wild encounters: grass tiles, encounter rates, battle trigger
9. Trainer battles: line-of-sight, pre/post dialogue, rewards
10. Items & inventory: bag UI, item effects
11. Saving & loading: serialization to localStorage
12. Routes & towns: real map content, connections
13. Gyms & story: progression gates, badge logic
14. Polish: music, weather, menus, title screen

## Rules for Claude Code
- **Always read existing files before modifying them.** Use `cat` or file read to check current state.
- **Run `npm run dev` after changes** to verify nothing is broken.
- **One system at a time.** Don't touch unrelated modules in the same edit.
- **Commit after each working milestone** with a descriptive message.
- **Use placeholder assets** (colored rectangles, simple shapes) until real sprites exist. Never block progress on missing art.
- **Type everything.** No `any` types. If a type is complex, define an interface in `types/index.ts`.
- **Test in browser.** After implementing something visual, confirm it renders correctly.
- **Gen III accuracy matters** for battle mechanics (damage formula, type chart, stat calc). For overworld and UX, faithfulness to GBA feel matters more than frame-perfect accuracy.
