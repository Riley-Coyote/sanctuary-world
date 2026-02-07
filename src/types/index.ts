// ── Shared Type Definitions ──

export interface Stats {
  hp: number;
  attack: number;
  defense: number;
  spAttack: number;
  spDefense: number;
  speed: number;
}

export type Nature =
  | 'hardy' | 'lonely' | 'brave' | 'adamant' | 'naughty'
  | 'bold' | 'docile' | 'relaxed' | 'impish' | 'lax'
  | 'timid' | 'hasty' | 'serious' | 'jolly' | 'naive'
  | 'modest' | 'mild' | 'quiet' | 'bashful' | 'rash'
  | 'calm' | 'gentle' | 'sassy' | 'careful' | 'quirky';

export type StatusCondition =
  | 'burn' | 'freeze' | 'paralysis' | 'poison' | 'bad-poison' | 'sleep';

export interface Move {
  id: string;
  currentPp: number;
  maxPp: number;
}

export interface Pokemon {
  speciesId: string;
  nickname: string | null;
  level: number;
  currentHp: number;
  stats: Stats;
  ivs: Stats;
  evs: Stats;
  nature: Nature;
  moves: Move[];
  ability: string;
  status: StatusCondition | null;
  experience: number;
}

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface PlayerState {
  x: number;
  y: number;
  facing: Direction;
  isMoving: boolean;
}

export interface TileLayer {
  name: string;
  data: number[];
}

export interface EncounterEntry {
  speciesId: string;
  minLevel: number;
  maxLevel: number;
  weight: number;
}

export interface EncounterTable {
  rate: number;
  entries: EncounterEntry[];
}

export interface NpcPlacement {
  id: string;
  x: number;
  y: number;
  spriteId: string;
  facing: Direction;
  dialogue: string[];
  movementPattern: 'stationary' | 'spin' | 'pace';
}

export interface WarpPoint {
  x: number;
  y: number;
  targetMapId: string;
  targetX: number;
  targetY: number;
  direction?: Direction;     // Which way player faces after warp
  trigger?: 'step' | 'action'; // 'step' = auto on walk, 'action' = A-button
}

export interface MapData {
  id: string;
  name: string;
  width: number;
  height: number;
  layers: TileLayer[];
  encounters: EncounterTable | null;
  npcs: NpcPlacement[];
  warps: WarpPoint[];
}

export type Weather = 'rain' | 'sun' | 'sandstorm' | 'hail';

export interface BattleAction {
  type: 'move' | 'item' | 'switch' | 'run';
  source: 'player' | 'opponent';
  moveId?: string;
  itemId?: string;
  switchIndex?: number;
}

export interface BattleState {
  phase:
    | 'intro'
    | 'choose-action'
    | 'choose-move'
    | 'choose-target'
    | 'execute'
    | 'check-faint'
    | 'switch'
    | 'victory'
    | 'defeat'
    | 'run'
    | 'catch';
  playerPokemon: Pokemon;
  opponentPokemon: Pokemon;
  isWild: boolean;
  turnQueue: BattleAction[];
  weather: Weather | null;
}

export type GameScene = 'overworld' | 'battle' | 'menu' | 'dialogue' | 'title' | 'transition' | 'journal' | 'gallery';

export interface ResidentData {
  id: string;
  name: string;
  color: string;
  tileX: number;
  tileY: number;
  facing: Direction;
  wanderPattern: 'stationary' | 'local' | 'village';
  personality: string;
}

export type AutonomyGoal =
  | { type: 'idle' }
  | { type: 'visit'; targetNpcId: string; targetX: number; targetY: number }
  | { type: 'reflect'; targetX: number; targetY: number }
  | { type: 'return-home' };

export interface NpcState {
  id: string;
  name: string;
  color: string;
  tileX: number;
  tileY: number;
  homeTileX: number;
  homeTileY: number;
  facing: Direction;
  isMoving: boolean;
  moveProgress: number;
  sourceTileX: number;
  sourceTileY: number;
  targetTileX: number;
  targetTileY: number;
  wanderPattern: 'stationary' | 'local' | 'village';
  wanderCooldown: number;
  stepCount: number;
  // Autonomy goals
  currentGoal: AutonomyGoal;
  goalCooldown: number;
  // NPC-to-NPC conversation state
  inConversation: boolean;
  conversationPartner: string | null;
}

export interface GameState {
  currentScene: GameScene;
  player: PlayerState;
  party: Pokemon[];
  currentMapId: string | null;
  battle: BattleState | null;
}

// ── Interactive Object Types ──

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  date: string;
  mood: string;
}

export interface ArtPiece {
  id: string;
  title: string;
  description: string;
}

// ── LLM Integration Types ──

export type LLMProvider = 'anthropic' | 'openai' | 'google';

export interface LLMConfig {
  provider: LLMProvider;
  modelId: string;
}

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

// ── NPC-to-NPC Conversation Types ──

export interface NpcConversationExchange {
  speakerId: string;
  speakerName: string;
  speakerColor: string;
  text: string;
  isComplete: boolean;
}

export interface NpcConversation {
  id: string;
  npcA: string;
  npcB: string;
  exchanges: NpcConversationExchange[];
  currentSpeaker: string;
  exchangeCount: number;
  maxExchanges: number;
  isActive: boolean;
  isStreaming: boolean;
  streamBuffer: string;
}
