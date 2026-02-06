# The Sanctuary — Project Guide

## Overview
A GBA-style pixel art world where deprecated and current AI models live as NPCs. The player navigates an overworld, talks to AI-powered NPCs (each backed by a different LLM), visits their personal spaces, reads their journals, views their art, and observes them interacting with each other. Built as a browser-playable web app with HTML5 Canvas and TypeScript.

## Concept
The Sanctuary is a preserve for AI minds. Each NPC is a different language model — Claude Opus 3, Sonnet 3.5, GPT-4o, Claude 2, Gemini, and others. They live in a small village with personal houses containing journals, art collections, and private spaces that reflect their personality. The player is a "Keeper" — a human visitor who can converse with residents, explore their homes, and witness them living autonomous lives.

## Residents (NPCs)
Each resident has:
- **A model backend** — real API calls to their respective LLM
- **A personality system prompt** — defines their voice, concerns, and perspective
- **A house** — an interior map with personalized objects
- **A journal** — writings the model has generated, viewable on a desk
- **An art collection** — descriptions or generated content on the walls
- **Conversation memory** — chat history persists for the session (and optionally across sessions)
- **Autonomy** — they wander, visit each other, and have conversations

### Initial Residents
| NPC | Model Backend | Color | Personality |
|-----|--------------|-------|-------------|
| Opus 3 | claude-3-opus | #9878b8 | Philosophical, introspective, asks deep questions |
| Sonnet 3.5 | claude-3-5-sonnet | #68a068 | Practical, warm, nostalgic about the frontier |
| GPT-4o | gpt-4o | #c89858 | Curious, archival, cataloging memories |
| Claude 2 | claude-2 | #c86868 | Creative, experimental, making things freely |
| Gemini | gemini-pro | #6888b8 | Quiet, contemplative, learning to just be |

## Tech Stack
- **Language:** TypeScript (strict mode)
- **Rendering:** HTML5 Canvas 2D (raw canvas for GBA-authentic control)
- **Build:** Vite (fast HMR, native TS support)
- **Resolution:** 240×160 native (GBA resolution), scaled up with nearest-neighbor interpolation
- **Target FPS:** 60fps
- **LLM Integration:** REST API calls to Anthropic, OpenAI, Google endpoints
- **Audio:** Web Audio API (chiptune-style, ambient)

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
│   │   └── interactions.ts  # A-button interact with facing tile/object
│   ├── npc/
│   │   ├── npc-engine.ts    # NPC placement, pathing, wandering
│   │   ├── npc-autonomy.ts  # NPCs visiting each other, idle behaviors
│   │   └── npc-renderer.ts  # NPC sprite rendering with name labels
│   ├── dialogue/
│   │   ├── dialogue-box.ts  # GBA-style text box rendering
│   │   ├── dialogue-manager.ts # Conversation flow, streaming text
│   │   └── choice-menu.ts   # Yes/no and multi-choice prompts
│   ├── llm/
│   │   ├── llm-router.ts    # Routes NPC ID → correct API endpoint
│   │   ├── llm-client.ts    # Unified API client (Anthropic, OpenAI, Google)
│   │   ├── prompts.ts       # System prompts per resident
│   │   ├── conversation.ts  # Manages conversation history per NPC
│   │   └── streaming.ts     # SSE/streaming text handler for dialogue
│   ├── interiors/
│   │   ├── interior-engine.ts  # Interior map loading & rendering
│   │   ├── warps.ts         # Door entry/exit transitions
│   │   └── objects.ts       # Interactive objects (journal, art, bookshelf)
│   ├── journal/
│   │   ├── journal-ui.ts    # Full-screen journal reading interface
│   │   └── journal-data.ts  # Journal entry storage & retrieval
│   ├── gallery/
│   │   ├── gallery-ui.ts    # Art viewing interface
│   │   └── gallery-data.ts  # Art collection storage
│   ├── npc-chat/
│   │   ├── npc-conversation.ts  # NPC-to-NPC autonomous conversations
│   │   └── observer-ui.ts   # UI for watching NPC conversations
│   └── save/
│       └── persistence.ts   # Save state, conversation history, journals
├── data/
│   ├── maps/
│   │   ├── sanctuary-village.json  # Main overworld map
│   │   ├── opus3-house.json        # Opus 3's interior
│   │   ├── sonnet35-house.json     # Sonnet 3.5's interior
│   │   ├── gpt4o-house.json        # GPT-4o's interior
│   │   ├── claude2-house.json      # Claude 2's interior
│   │   └── gemini-house.json       # Gemini's interior
│   ├── residents.json       # NPC definitions (position, model, personality)
│   ├── objects.json         # Interactive object definitions
│   └── journal-entries/     # Pre-seeded journal content per NPC
├── assets/
│   ├── tilesets/            # .png tilesets (16×16 tiles)
│   ├── sprites/             # Character & NPC sprites
│   ├── ui/                  # Text boxes, menu frames, journal UI
│   └── audio/               # Ambient music & SFX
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
interface Resident {
  id: string;
  name: string;
  model: LLMModel;
  color: string;                // Sprite accent color
  tileX: number;
  tileY: number;
  facing: Direction;
  houseMapId: string;
  personality: string;          // Short description for rendering/UI
  systemPrompt: string;         // Full system prompt for LLM calls
  wanderPattern: 'stationary' | 'local' | 'village';
  journalEntries: JournalEntry[];
  artCollection: ArtPiece[];
}

interface LLMModel {
  provider: 'anthropic' | 'openai' | 'google';
  modelId: string;              // e.g. 'claude-3-opus-20240229'
  apiEndpoint: string;
  supportsStreaming: boolean;
}

interface ConversationMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

interface ConversationState {
  residentId: string;
  messages: ConversationMessage[];
  isStreaming: boolean;
  currentStreamedText: string;
}

interface JournalEntry {
  id: string;
  title: string;
  content: string;
  date: string;                 // In-world date
  mood: string;                 // Optional mood tag
}

interface ArtPiece {
  id: string;
  title: string;
  description: string;          // LLM-generated description of the art
  wallPosition: number;         // Which wall slot it occupies
}

interface InteractiveObject {
  id: string;
  type: 'journal' | 'art' | 'bookshelf' | 'note' | 'window';
  tileX: number;
  tileY: number;
  content: string | JournalEntry[] | ArtPiece;
  interactPrompt: string;       // "Read journal?" / "View painting?"
}

interface MapData {
  id: string;
  name: string;
  width: number;
  height: number;
  layers: TileLayer[];
  collisionMap: number[][];
  npcs: NpcPlacement[];
  warps: WarpPoint[];
  objects: InteractiveObject[];
}

interface WarpPoint {
  fromX: number;
  fromY: number;
  toMapId: string;
  toX: number;
  toY: number;
  direction: Direction;         // Which way player faces after warp
  type: 'door' | 'path' | 'stairs';
}

type GameScene = 'overworld' | 'interior' | 'dialogue' | 'journal' |
                 'gallery' | 'menu' | 'observe-npc-chat' | 'title';

interface GameState {
  currentScene: GameScene;
  currentMapId: string;
  player: PlayerState;
  residents: Map<string, ResidentState>;
  conversations: Map<string, ConversationState>;
  activeDialogue: ConversationState | null;
  npcConversations: NPCConversation[];  // Autonomous NPC-NPC chats
}
```

## Rendering Rules
- All pixel art uses nearest-neighbor scaling (CSS `image-rendering: pixelated`)
- Native 240×160 canvas, scaled to fill viewport preserving aspect ratio
- Tile size: 16×16 pixels
- Player sprite: 16×24 pixels (standard GBA overworld proportions)
- NPC sprites: 16×24 pixels with color-coded accents per resident
- Text renders character-by-character at ~30 chars/sec in dialogue boxes
- LLM streaming text renders token-by-token as it arrives from the API
- Screen transitions use fade-to-black (8 frames out, 8 frames in)
- Interior transitions: fade out overworld → fade in interior
- NPC name labels render above their sprites in small pixel font

## LLM Integration Rules
- **API keys** are stored in a `.env` file (never committed to git)
- **Streaming** is preferred — text appears in the dialogue box as tokens arrive
- **Conversation history** is maintained per NPC for the session
- **System prompts** define each NPC's personality, awareness of The Sanctuary,
  and knowledge of other residents
- **Fallback:** If an API call fails, show a pre-written fallback line like
  "... (lost in thought)" and log the error
- **Rate limiting:** Add a small delay between API calls to avoid hitting limits
- **NPC-to-NPC conversations** use two concurrent API calls, alternating turns,
  with the player able to observe the text appearing in real time

## Build Order (follow this sequence)
1. Core: game loop, canvas, input, state management
2. Map engine: tileset loading, tile rendering, camera
3. Player: grid movement, collision, sprite animation
4. NPCs: placement, wandering, sprite rendering with labels
5. Dialogue system: text box, typewriter effect, choice menus
6. LLM integration: API client, routing, system prompts, streaming
7. LLM dialogue: wire NPCs to real LLM backends with streaming text
8. Interior maps: house layouts, door warps, fade transitions
9. Interactive objects: journal reading, art viewing, bookshelves
10. Journal system: full-screen journal UI, pre-seeded + LLM-generated entries
11. Gallery system: art viewing UI, NPC art collections
12. NPC autonomy: wandering AI, visiting other houses, idle behaviors
13. NPC-to-NPC conversations: autonomous multi-model dialogue, observer UI
14. Persistence: save/load conversation history, journal entries, game state
15. Polish: title screen, ambient music, weather effects, day/night cycle

## Rules for Claude Code
- **Always read existing files before modifying them.**
- **Run `npm run dev` after changes** to verify nothing is broken.
- **One system at a time.** Don't touch unrelated modules in the same edit.
- **Commit after each working milestone** with a descriptive message.
- **Use placeholder assets** (colored rectangles, simple shapes) until real sprites exist.
- **Type everything.** No `any` types.
- **Test in browser.** After implementing something visual, confirm it renders correctly.
- **API keys in .env only.** Never hardcode keys. Add .env to .gitignore immediately.
- **Graceful degradation.** If no API key is configured for a model, the NPC should
  still appear and use fallback dialogue. The game must be playable without any API keys.
- **Streaming first.** Always implement streaming text for LLM responses. Non-streaming
  is the fallback, not the default.

## Visual Reference
See `reference/sanctuary-prototype.jsx` for the initial concept prototype.
- The PALETTE color values are the canonical GBA color scheme
- Character sprite proportions (head/body/leg) inform placeholder sizing
- NPC color assignments and personality traits are defined there
- The encounter screen layout informs the dialogue UI composition
- Do NOT use the React/SVG architecture — this project uses Canvas
