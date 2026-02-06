# Claude Code Prompts — Pokémon Sapphire Clone

Copy-paste these into Claude Code one at a time. Wait for each phase to be
working and committed before moving to the next.

---

## PHASE 1 — Project Scaffolding & Core Loop

```
Initialize this project as a GBA-style Pokémon game. Read CLAUDE.md first for
the full architecture spec.

Step by step:

1. Run `npm init -y`, install vite and typescript as dev dependencies. Create
   a tsconfig.json with strict mode. Create a vite.config.ts that serves
   index.html from the root.

2. Create the folder structure defined in CLAUDE.md under src/.

3. Implement the core systems:
   - `src/core/game-loop.ts`: Fixed timestep game loop at 60fps using
     requestAnimationFrame with delta accumulation. Exposes update(dt) and
     render() hooks.
   - `src/core/renderer.ts`: Creates a 240x160 canvas, scales it to fill the
     viewport with nearest-neighbor interpolation and correct aspect ratio.
     Provides a getContext() method and a clear() method.
   - `src/core/input.ts`: Keyboard input manager mapping arrow keys to
     directions, Z to A-button, X to B-button, Enter to Start. Tracks
     pressed/justPressed/released state per key per frame.
   - `src/core/state.ts`: Define the GameState interface and create an initial
     state with currentScene set to 'overworld' and an empty player party.
   - `src/core/events.ts`: Simple typed event bus with on(), off(), emit().

4. Create `src/main.ts` that initializes all core systems, starts the game
   loop, and renders a test screen: fill the canvas with a green background
   (#88c070 — the GBA grass green) and draw a 16x16 red square that moves
   with arrow keys at 1 tile per keypress (grid-locked, not smooth).

5. Create `index.html` that loads main.ts via Vite, with a black background
   body and the canvas centered.

6. Verify: run `npm run dev`, open the browser, confirm the green screen
   renders at the correct aspect ratio, and the red square moves on the grid
   with arrow keys.

After everything works, run `git init && git add -A && git commit -m "Phase 1: core loop, renderer, input, state, event bus"`.
```

---

## PHASE 2 — Map Engine & Tileset Rendering

```
Read CLAUDE.md, then read all existing files in src/core/ to understand the
current state.

Implement the map engine:

1. Create a simple placeholder tileset: a 64x16 PNG containing four 16x16
   tiles — grass (green), path (tan), water (blue), wall (dark). Generate
   this programmatically using canvas and save it, or create it as a
   colored-rectangle tileset in code.

2. `src/systems/map/map-engine.ts`:
   - Loads a MapData JSON (use the interface from CLAUDE.md)
   - Renders tile layers to the canvas using the tileset
   - Implements a camera that follows the player and clamps to map edges
   - Handles maps larger than the 240x160 viewport (15x10 tiles visible)

3. Create a test map in `src/data/maps/test-town.json`:
   - 30x20 tiles (twice viewport size to test scrolling)
   - Grass base layer, a path through the middle, water along one edge,
     walls forming a few buildings
   - A collision layer marking water and walls as impassable

4. `src/systems/map/collision.ts`:
   - Reads the collision layer from the map
   - Provides `isPassable(x, y): boolean`

5. Integrate with the game loop: replace the green test screen with the map
   rendering. The red square should now move on the map with the camera
   following it, and should be blocked by collision tiles.

Verify: the map renders, scrolls with the player, and collision works.
Then commit: `git add -A && git commit -m "Phase 2: map engine, tileset, collision, camera"`.
```

---

## PHASE 3 — Player Character & Sprite Animation

```
Read CLAUDE.md and all files in src/core/ and src/systems/map/.

Replace the red square with a proper player character:

1. Generate a placeholder player spritesheet programmatically: a 64x96 PNG
   containing a 4x4 grid of 16x24 sprites. 4 directions (down, left, right,
   up) x 3 frames (stand, walk1, walk2) + 1 extra column. Use simple
   colored shapes — a head circle, body rectangle, different colored pixels
   for facing direction. This doesn't need to be beautiful, just
   distinguishable.

2. `src/systems/player/movement.ts`:
   - Grid-locked movement: press a direction -> character walks exactly one
     tile (16px) over ~12 frames (200ms), then stops
   - Holding the key queues the next step immediately
   - Cannot move during a step (no diagonal, no interrupting)
   - Collision check before each step via the map collision system
   - Updates GameState.player.x, y, facing

3. `src/systems/player/animations.ts`:
   - Sprite animation controller
   - Idle: frame 0 of current direction
   - Walking: cycles through walk frames during movement
   - Renders the 16x24 sprite at the correct canvas position relative to
     camera

4. Wire into the game loop: player renders on top of the map, camera follows
   player position smoothly.

Verify: character sprite renders, animates while walking, stops cleanly on
the grid, blocked by collision tiles, camera follows smoothly.
Commit: `git add -A && git commit -m "Phase 3: player sprite, grid movement, walk animation"`.
```

---

## PHASE 4 — NPC System & Dialogue

```
Read CLAUDE.md and all existing src/ files.

Implement NPCs and the dialogue system:

1. `src/systems/npc/npc-engine.ts`:
   - Reads NPC placements from MapData
   - NPCs have: position, sprite, facing direction, dialogue lines,
     optional movement pattern (stationary, spin, pace)
   - NPCs register as collision (player can't walk through them)
   - Renders NPCs on the map layer

2. `src/systems/npc/dialogue.ts`:
   - When player presses A facing an NPC, trigger dialogue
   - Switches GameScene to 'dialogue'
   - Renders a GBA-style text box at the bottom of the screen:
     dark semi-transparent box with white border, 2 lines of text
   - Typewriter effect at ~30 chars/sec
   - Press A to advance to next line or close
   - Support for simple yes/no choice prompts

3. Create placeholder NPC sprites (same approach as player — colored shapes)

4. Add 2-3 NPCs to test-town.json with dialogue lines.

Verify: NPCs render on map, player can't walk through them, pressing A
triggers dialogue with typewriter text, A advances/closes dialogue.
Commit: `git add -A && git commit -m "Phase 4: NPCs, dialogue system, text boxes"`.
```

---

## PHASE 5 — Battle Engine (Core Mechanics)

```
Read CLAUDE.md (especially the damage formula and BattleState type) and all
existing src/ files.

Build the battle system — mechanics first, then UI:

1. `src/data/type-chart.json`: Full 18x18 Gen III type effectiveness chart.

2. `src/data/pokemon.json`: Add 6 starter Pokemon with accurate Gen III base
   stats, types, and 4 moves each. Include: Treecko line (Treecko, Grovyle,
   Sceptile), and Mudkip line (Mudkip, Marshtomp, Swampert). Use real stats.

3. `src/data/moves.json`: Add the moves those 6 Pokemon know. Include:
   Pound, Absorb, Tackle, Water Gun, Mud Shot, Razor Leaf, Surf at minimum.
   Each move needs: power, accuracy, pp, type, category (physical/special).

4. `src/systems/battle/damage.ts`: Gen III damage formula exactly as
   specified in CLAUDE.md. Include STAB, type effectiveness, random factor.

5. `src/systems/battle/engine.ts`: Battle state machine implementing the
   BattleState phases from CLAUDE.md. Handle: choosing moves, speed-based
   turn order, executing moves, applying damage, checking faints, victory/
   defeat transitions.

6. `src/systems/battle/ui.ts`: Render a battle scene:
   - Black background with two Pokemon sprites (use colored rectangles as
     placeholders — 64x64 front sprite, 64x64 back sprite)
   - HP bars with current/max HP
   - Move selection menu (4 moves in a 2x2 grid)
   - Action menu: Fight / Bag / Pokemon / Run
   - Text box showing battle narration ("Treecko used Absorb!", "It's super
     effective!")
   - Animate HP bar decreasing smoothly

7. `src/systems/battle/types.ts`: Type effectiveness lookup using the chart.

8. Wire a test: pressing Enter on the overworld triggers a test battle
   (player Treecko Lv15 vs wild Mudkip Lv13). After battle ends, return
   to overworld.

Verify: battle triggers, moves deal correct damage with type effectiveness,
HP bars animate, battle ends on faint, returns to overworld.
Commit: `git add -A && git commit -m "Phase 5: battle engine, damage calc, type chart, battle UI"`.
```

---

## PHASE 6 — Wild Encounters & Party Management

```
Read CLAUDE.md and all existing src/ files.

1. `src/systems/overworld/encounters.ts`:
   - Certain map tiles flagged as "tall grass" in the encounter layer
   - Each step on tall grass has a chance to trigger a wild encounter
   - Encounter rate: ~8.5% per step (Gen III rate for normal grass)
   - Pull from the map's encounter table (species + level range)
   - Generate a wild Pokemon with random IVs and nature

2. `src/systems/pokemon/party.ts`:
   - Player party: array of up to 6 Pokemon
   - Initialize with a starter (Treecko Lv5) on game start
   - Party menu: view stats, reorder, check moves

3. `src/systems/pokemon/stats.ts`:
   - Full Gen III stat calculation: base stats + IVs + EVs + nature modifier
   - HP formula: ((2*Base + IV + EV/4) * Level/100) + Level + 10
   - Other stats: (((2*Base + IV + EV/4) * Level/100) + 5) * nature

4. `src/systems/battle/ai.ts`:
   - Wild Pokemon: select moves randomly
   - (Trainer AI will come later)

5. Add tall grass tiles to test-town.json with an encounter table
   (Zigzagoon, Poochyena, Wurmple — add these to pokemon.json with stats).

6. Add experience gain after battle victory using Gen III exp formula.
   Pokemon should level up and learn new moves at appropriate levels.

Verify: walking in grass triggers random encounters, battles work with
party's lead Pokemon, exp is gained, level-ups occur.
Commit: `git add -A && git commit -m "Phase 6: wild encounters, party, stats, exp/leveling"`.
```

---

## Phases 7+ (expand these when you get here)

**Phase 7 — Trainer Battles:** NPC trainers with line-of-sight trigger (!
exclamation mark animation), pre-battle dialogue, trainer parties, reward
money, no-flee rule.

**Phase 8 — Items & Inventory:** Bag with pockets (items, medicine, pokeballs,
TMs, key items). Potion/Super Potion healing. Pokeball catching mechanic with
Gen III catch formula. In-battle item use.

**Phase 9 — Pokemon Center & Mart:** Heal party at center, buy/sell at mart.
Building interiors as separate maps with warp points.

**Phase 10 — Multiple Routes:** Build 2-3 connected routes with varied
encounter tables, terrain, and trainers. Map transitions with fade effect.

**Phase 11 — First Gym:** Gym puzzle (simple switch/gate), gym trainers, gym
leader with better AI, badge reward unlocking an HM.

**Phase 12 — Save System:** Serialize full game state to localStorage. Save/
load from menu. Continue from title screen.

**Phase 13 — Title Screen & Polish:** Title screen with animated logo,
New Game / Continue. Menu system (Pokedex placeholder, Pokemon, Bag, Save,
Options). Music and SFX integration.
