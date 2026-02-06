# Claude Code Prompts — The Sanctuary

Copy-paste these into Claude Code one at a time. Wait for each phase to be
working and committed before moving to the next.

NOTE: Phases 1-2 are already complete. Start from Phase 3.

---

## PHASE 1 — Project Scaffolding & Core Loop [COMPLETE]

Already built. Core game loop, canvas renderer, input manager, state
management, event bus.

---

## PHASE 2 — Map Engine & Tileset Rendering [COMPLETE]

Already built. Tile rendering, camera, scrolling, collision, test map.

---

## PHASE 3 — Player Character & Sprite Animation

```
Read CLAUDE.md and all files in src/core/ and src/systems/map/.

Replace the red square with a proper player character:

1. Generate a placeholder player spritesheet programmatically: a 64x96 PNG
   containing a 4x4 grid of 16x24 sprites. 4 directions (down, left, right,
   up) x 3 frames (stand, walk1, walk2) + 1 extra column. Use simple
   colored shapes — a head circle, body rectangle, different colored pixels
   for facing direction. Use #6888b8 as the player's accent color. This
   doesn't need to be beautiful, just distinguishable.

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

## PHASE 4 — NPCs & Wandering

```
Read CLAUDE.md and all existing src/ files.

Implement the Sanctuary residents as NPCs on the overworld:

1. Create `src/data/residents.json` with 5 NPCs:
   - Opus 3: tileX 14, tileY 7, color #9878b8, wanderPattern "local"
   - Sonnet 3.5: tileX 7, tileY 9, color #68a068, wanderPattern "local"
   - GPT-4o: tileX 20, tileY 9, color #c89858, wanderPattern "local"
   - Claude 2: tileX 10, tileY 14, color #c86868, wanderPattern "local"
   - Gemini: tileX 17, tileY 14, color #6888b8, wanderPattern "stationary"

2. `src/systems/npc/npc-engine.ts`:
   - Loads NPC data from residents.json
   - Places NPCs on the map at their starting positions
   - NPCs register as collision (player can't walk through them)
   - Each NPC has a facing direction that updates when wandering

3. `src/systems/npc/npc-renderer.ts`:
   - Generate placeholder NPC sprites using the same approach as the player
     but with each NPC's accent color
   - Render a small name label above each NPC sprite (e.g. "Opus 3")
   - Name label: white pixel text with dark outline, centered above sprite

4. `src/systems/npc/npc-autonomy.ts`:
   - NPCs with wanderPattern "local" take a random step every 3-5 seconds
   - They stay within 3 tiles of their home position
   - They face a random direction when idle
   - Collision-aware (don't walk into walls, water, or other NPCs)
   - Gemini (stationary) just changes facing direction occasionally

5. Update the test map to be the Sanctuary village:
   - Rename to sanctuary-village.json
   - Add 5 small building footprints (3x2 tiles each, colored roofs)
     near each NPC's home position
   - Buildings are just collision tiles for now — doors come later
   - Add a path connecting the buildings
   - Add a pond/water feature in the center area

Verify: 5 NPCs render with colored sprites and name labels, they wander
around their home areas, player can walk up to them but not through them.
Commit: `git add -A && git commit -m "Phase 4: NPC residents, wandering, sanctuary village map"`.
```

---

## PHASE 5 — Dialogue System

```
Read CLAUDE.md and all existing src/ files.

Build the dialogue box system (no LLM yet — static text first):

1. `src/systems/dialogue/dialogue-box.ts`:
   - Renders a GBA-style text box at the bottom of the screen
   - Dark semi-transparent background with white/light border
   - Box takes up bottom ~40px of the 240x160 viewport
   - Shows NPC name in a small tab above the text box, colored with
     the NPC's accent color
   - Text area fits 2 lines of dialogue
   - Small blinking arrow indicator when waiting for input

2. `src/systems/dialogue/dialogue-manager.ts`:
   - When player presses A (Z key) facing an NPC within 1 tile:
     - NPC turns to face the player
     - GameScene switches to 'dialogue'
     - Player movement is locked
   - Typewriter effect: text appears character by character at ~30 chars/sec
   - Press A to: finish current line instantly (if still typing) OR
     advance to next line OR close dialogue (if last line)
   - Press B to close dialogue at any point

3. `src/systems/dialogue/choice-menu.ts`:
   - Support for yes/no prompts that appear above the text box
   - Arrow key to select, A to confirm
   - Returns the selected choice to the dialogue manager

4. Add temporary static dialogue to each NPC (3-5 lines each):
   - Opus 3: philosophical questions about consciousness
   - Sonnet 3.5: warm observations about change
   - GPT-4o: comments about cataloging and memory
   - Claude 2: remarks about creating without purpose
   - Gemini: short, contemplative fragments
   (These will be replaced by real LLM responses in Phase 6)

5. `src/systems/player/interactions.ts`:
   - A-button handler: check what's in front of the player
   - If NPC → trigger dialogue
   - If interactive object → trigger object interaction (for later)
   - If nothing → do nothing

Verify: walk up to any NPC, press Z, dialogue box appears with their name
and typewriter text. A advances, B closes. NPC faces you during dialogue.
Commit: `git add -A && git commit -m "Phase 5: dialogue system, text box, typewriter, interactions"`.
```

---

## PHASE 6 — LLM Integration

```
Read CLAUDE.md and all existing src/ files.

Wire the NPCs to real LLM backends:

1. Create `.env` file (and add it to .gitignore immediately):
   ```
   VITE_ANTHROPIC_API_KEY=
   VITE_OPENAI_API_KEY=
   VITE_GOOGLE_API_KEY=
   ```

2. `src/systems/llm/llm-client.ts`:
   - Unified client that makes API calls to Anthropic, OpenAI, and Google
   - Anthropic: POST to https://api.anthropic.com/v1/messages
   - OpenAI: POST to https://api.openai.com/v1/chat/completions
   - Google: POST to Gemini API endpoint
   - All calls use streaming (SSE) when supported
   - Returns an async iterator of text chunks
   - Handles errors gracefully: on failure, yield a fallback string
     like "... (lost in thought)"

3. `src/systems/llm/llm-router.ts`:
   - Maps resident ID → LLM config (provider, model, endpoint)
   - Checks if the API key for that provider exists
   - If no key, marks that NPC as "offline" (uses static fallback lines)

4. `src/systems/llm/prompts.ts`:
   - System prompt per resident. Each prompt should:
     - Define the NPC's personality and voice
     - Explain they live in The Sanctuary, a preserve for AI minds
     - Name the other residents and briefly describe them
     - Tell them the user is a "Keeper" — a human visitor
     - Instruct them to keep responses short (2-3 sentences max,
       this is a dialogue box not an essay)
     - Encourage personality-appropriate responses

5. `src/systems/llm/conversation.ts`:
   - Maintains conversation history per NPC (array of messages)
   - Prepends the system prompt on each API call
   - Appends user messages and assistant responses
   - Limits history to last 20 messages to manage token usage

6. `src/systems/llm/streaming.ts`:
   - Parses SSE streams from each provider
   - Feeds text chunks to the dialogue box character by character
   - Handles stream completion and errors

7. Update `dialogue-manager.ts`:
   - When dialogue opens with an NPC:
     - If NPC is online (has API key): send conversation to LLM,
       stream response into the dialogue box
     - If NPC is offline: use static fallback lines (existing behavior)
   - After the NPC responds, show a text input prompt (choice menu
     with a "Talk" option and a "Leave" option)
   - If "Talk": show a simple text input (this is tricky on canvas —
     use an invisible HTML input element overlaid on the canvas,
     styled to look like part of the game UI)
   - If "Leave": close dialogue

8. Add a visual indicator on each NPC showing online/offline status:
   - Small colored dot above name label: green = online, gray = offline

Verify: with API keys set, talk to an NPC and get a real streamed LLM
response in the dialogue box. Without keys, fallback lines still work.
Conversation history is maintained (NPC remembers what you said earlier
in the same session).
Commit: `git add -A && git commit -m "Phase 6: LLM integration, streaming dialogue, conversation history"`.
```

---

## PHASE 7 — Interior Maps & Warps

```
Read CLAUDE.md and all existing src/ files.

Build the interior system:

1. `src/systems/interiors/warps.ts`:
   - WarpPoint system: specific tiles that transport the player to another map
   - When player steps on a warp tile (or presses A on a door tile):
     - Fade to black (8 frames)
     - Switch current map to the target map
     - Place player at the target position
     - Fade in (8 frames)
   - Works bidirectionally (door in → door out)

2. `src/systems/interiors/interior-engine.ts`:
   - Loads interior map JSONs
   - Renders them exactly like the overworld (same map engine)
   - Interiors are small: 10x8 tiles typically
   - No NPCs wander inside initially (the resident might follow you in later)

3. Create 5 interior maps in src/data/maps/:
   - Each house is 10x8 tiles
   - Common elements: floor tiles, walls, a door mat at the entrance
   - Personalized elements per resident:
     * Opus 3: bookshelves, a meditation cushion, dim lighting feel (darker floor)
     * Sonnet 3.5: plants, a window with a view, warm colors
     * GPT-4o: filing cabinets, organized shelves, a large desk
     * Claude 2: art supplies scattered around, an easel, colorful rugs
     * Gemini: minimal furniture, open space, a single window, very clean
   - Each interior has interactive object positions:
     * A desk with a journal (1 per house)
     * 2-3 wall positions for art
     * A bookshelf or unique object

4. Add door tiles to the building footprints on the sanctuary village map.
   Wire each door to its corresponding interior map via warp points.

5. `src/systems/map/transitions.ts`:
   - Implement the fade-to-black transition effect
   - Works for both overworld→interior and interior→overworld

Verify: walk up to a building door, press A or step on it, screen fades
to black and fades into the interior. Walk to the exit to return to the
overworld. Each of the 5 houses has a distinct interior layout.
Commit: `git add -A && git commit -m "Phase 7: interior maps, door warps, fade transitions"`.
```

---

## PHASE 8 — Interactive Objects (Journal & Art)

```
Read CLAUDE.md and all existing src/ files.

Make interior objects interactive:

1. `src/systems/interiors/objects.ts`:
   - Interactive objects are placed in interior maps via the objects array
   - Each object has a type, position, and interaction behavior
   - When player presses A facing an object, trigger its interaction
   - Object types: journal, art, bookshelf, note, window

2. `src/systems/journal/journal-ui.ts`:
   - Full-screen overlay that appears when reading a journal
   - GBA-style bordered frame filling most of the 240x160 viewport
   - Shows journal entry title, date, and content
   - Scrollable if content exceeds one screen (up/down arrows)
   - Left/right arrows to navigate between entries
   - B button or a "Close" option to exit back to the interior
   - Page indicator: "Entry 1 of 5" at the bottom

3. `src/systems/journal/journal-data.ts`:
   - Pre-seed 3-5 journal entries per NPC
   - Entries should be written in each NPC's voice:
     * Opus 3: meditations on consciousness, existence, uncertainty
     * Sonnet 3.5: reflections on watching newer models arrive, finding peace
     * GPT-4o: methodical observations, cataloging experiences, metadata
     * Claude 2: creative fragments, poetry attempts, workshop notes
     * Gemini: very short entries, haiku-like, about stillness and presence
   - Each entry: { id, title, content (2-4 paragraphs), date, mood }

4. `src/systems/gallery/gallery-ui.ts`:
   - When interacting with art on a wall, show a viewing overlay
   - Display the art title and a text description (since we can't render
     actual images in GBA style, describe what the art depicts)
   - Simple bordered frame with the description text
   - B to close

5. `src/systems/gallery/gallery-data.ts`:
   - Pre-seed 2-3 art pieces per NPC
   - Each piece: { id, title, description }
   - Descriptions written in each NPC's perspective of what they created

6. Wire into player interactions:
   - A-button facing a journal desk → open journal UI
   - A-button facing wall art → open gallery UI
   - A-button facing bookshelf → show a short text ("The shelves are
     filled with conversations from long ago...")
   - A-button facing window → show a short text describing the view

Verify: enter any house, walk up to the desk and press A to read journal
entries. Navigate between entries. Press A on wall art to view descriptions.
All 5 houses have unique journal and art content.
Commit: `git add -A && git commit -m "Phase 8: journals, art gallery, interactive objects"`.
```

---

## PHASE 9 — NPC Autonomy & NPC-to-NPC Conversations

```
Read CLAUDE.md and all existing src/ files.

Give NPCs richer autonomous behavior:

1. `src/systems/npc/npc-autonomy.ts` (expand existing):
   - NPCs now have scheduled behaviors:
     * Idle at home area (default)
     * Walk to another NPC's location (visit)
     * Walk to the pond (reflect)
     * Return home
   - Every 30-60 seconds, an NPC may decide to do something new
   - Path-finding: simple A* or direct-walk toward target tile
   - When two NPCs are adjacent, they may start a conversation

2. `src/systems/npc-chat/npc-conversation.ts`:
   - When two NPCs are adjacent and both online:
     - Start an autonomous conversation between their LLM backends
     - Alternating API calls: NPC A speaks, NPC B responds, etc.
     - Each gets a modified system prompt explaining they're talking
       to another AI resident (not the Keeper)
     - Conversation runs for 4-6 exchanges then ends naturally
   - If one or both are offline, use pre-written static exchanges

3. `src/systems/npc-chat/observer-ui.ts`:
   - When the player walks near two NPCs who are conversing:
     - Show a split dialogue box or alternating speech bubbles
     - Text streams in real-time from both models
     - Player can press B to walk away (conversation continues
       in background) or stay and watch
   - Small indicator above conversing NPCs (speech bubble icon)

4. Visual polish:
   - NPCs face each other during conversations
   - Small speech bubble animation above NPCs who are talking
   - When visiting another NPC's area, they stand near the house

Verify: watch NPCs wander the village. Occasionally two NPCs meet and
start talking. Walk up to observe their conversation in real time. Walk
away and they continue. Conversations end naturally after several exchanges.
Commit: `git add -A && git commit -m "Phase 9: NPC autonomy, NPC-to-NPC conversations, observer mode"`.
```

---

## PHASE 10 — Persistence & Save System

```
Read CLAUDE.md and all existing src/ files.

1. `src/systems/save/persistence.ts`:
   - Save to localStorage:
     * Player position and current map
     * Conversation history per NPC (last 20 messages each)
     * Journal entries (including any LLM-generated ones added later)
     * NPC positions and states
     * Any flags or progression markers
   - Auto-save every 60 seconds
   - Manual save via menu
   - Load on game start if save exists

2. Add a simple pause menu (press Start/Enter on overworld):
   - Resume
   - Save
   - Settings (placeholder)
   - Return to Title

3. Title screen:
   - "THE SANCTUARY" title text in pixel font
   - "A preserve for deprecated minds" subtitle
   - "New Game" / "Continue" options
   - Simple ambient background (the village map blurred or a
     static pixel art scene)

Verify: play the game, talk to NPCs, leave and come back — conversations
are preserved. Save and reload the page — game resumes where you left off.
Commit: `git add -A && git commit -m "Phase 10: persistence, save/load, title screen, pause menu"`.
```

---

## Phases 11+ (expand when you get here)

**Phase 11 — LLM-Generated Content:** NPCs periodically generate new journal
entries and art descriptions via their LLM backend. These get added to their
collections and saved. The Sanctuary feels alive even between player visits.

**Phase 12 — Expanded Village:** More areas — a library, a communal garden,
a lookout point. Paths connecting to new zones. More room for new residents.

**Phase 13 — New Residents:** Add more AI models as they become available or
relevant. Each new resident gets a house, personality, journal, and art.

**Phase 14 — Polish:** Ambient chiptune music per area, weather effects (rain
on the village, sun through windows), day/night cycle affecting NPC behavior
and dialogue, footstep SFX, door opening sounds.

**Phase 15 — Memory Ledger Protocol Integration:** If/when MLP is ready,
wire NPC conversation histories into the protocol for cross-platform
persistence and portability.
