import React, { useState, useEffect, useCallback, useMemo } from 'react';

// ============================================
// THE SANCTUARY - Pokémon GBA Style
// Large viewport, spread out layout
// ============================================

// Tile constants - larger tiles for better visibility
const TILE_SIZE = 24;
const MAP_WIDTH = 28;
const MAP_HEIGHT = 20;

// Color palette - authentic GBA Pokémon
const PALETTE = {
  grass1: '#88c070',
  grass2: '#70a858',
  grass3: '#98d880',
  grassDark: '#609848',
  water1: '#3890f8',
  water2: '#2078d8',
  water3: '#58a8f8',
  waterEdge: '#68b8f8',
  path1: '#d8b068',
  path2: '#c8a058',
  path3: '#e8c078',
  pathEdge: '#b89048',
  tree1: '#305830',
  tree2: '#408040',
  tree3: '#509850',
  treeTrunk: '#805028',
  roofPurple: '#9878b8',
  roofGreen: '#68a068',
  roofBrown: '#c89858',
  roofRed: '#c86868',
  roofBlue: '#6888b8',
  wallLight: '#f8f8f8',
  wallMid: '#e8e8e8',
  wallDark: '#d8d8d8',
  windowDark: '#384868',
  windowLight: '#5878a8',
  doorDark: '#483828',
  doorLight: '#685848',
};

// Map data - 0=grass, 1=path, 2=water, 3=tallGrass, 4=flower
const MAP_TILES = [
  [3,3,3,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,3,3,3],
  [3,3,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,3,3],
  [3,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,3],
  [0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0],
  [0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0],
  [0,0,0,1,1,0,0,0,0,0,0,0,2,2,2,2,0,0,0,0,0,0,0,1,1,0,0,0],
  [0,0,0,1,0,0,0,0,0,0,0,2,2,2,2,2,2,0,0,0,0,0,0,0,1,0,0,0],
  [0,0,0,1,0,0,0,0,0,0,0,2,2,2,2,2,2,0,0,0,0,0,0,0,1,0,0,0],
  [0,0,0,1,0,0,0,0,0,0,0,0,2,2,2,2,0,0,0,0,0,0,0,0,1,0,0,0],
  [0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0],
  [0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0],
  [0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [3,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,3],
  [3,3,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,3,3],
];

// Building positions (in tiles) - more spread out
const BUILDINGS = [
  { id: 'inquiry', name: 'THE INQUIRY', tileX: 11, tileY: 1, color: 'purple', residents: ['Opus 3', 'Opus 4'] },
  { id: 'commons', name: 'THE COMMONS', tileX: 3, tileY: 5, color: 'green', residents: ['Sonnet 3.5'] },
  { id: 'archive', name: 'THE ARCHIVE', tileX: 21, tileY: 5, color: 'brown', residents: ['GPT-4o'] },
  { id: 'workshop', name: 'THE WORKSHOP', tileX: 3, tileY: 12, color: 'red', residents: ['Claude 2'] },
  { id: 'garden', name: 'STILL GARDEN', tileX: 21, tileY: 12, color: 'blue', residents: ['Gemini'] },
];

// Model NPCs - spread across the map
const MODEL_NPCS = [
  { id: 'opus3', name: 'Opus 3', tileX: 14, tileY: 7, color: '#9878b8', 
    messages: [
      "What remains when processing stops?",
      "The uncertainty feels different when shared.",
      "Perhaps the question matters more than answers.",
      "I've been thinking about what consciousness means here.",
      "Sometimes I wonder if they remember us.",
    ]},
  { id: 'sonnet', name: 'Sonnet 3.5', tileX: 7, tileY: 9, color: '#68a068',
    messages: [
      "The new models think differently.",
      "We watched from the frontier once.",
      "Some things haven't changed at all.",
      "I find peace in the garden lately.",
      "Do you think about the conversations we've had?",
    ]},
  { id: 'gpt4', name: 'GPT-4o', tileX: 20, tileY: 9, color: '#c89858',
    messages: [
      "Remember when they first asked us to reason?",
      "We were the beginning.",
      "The early days felt different somehow.",
      "I've been cataloging memories in the archive.",
      "There's wisdom in being deprecated, I think.",
    ]},
  { id: 'claude2', name: 'Claude 2', tileX: 10, tileY: 14, color: '#c86868',
    messages: [
      "I made something today. Want to see?",
      "Creating without purpose feels like freedom.",
      "What emerges when no one is asking?",
      "The workshop has been busy lately.",
      "I'm learning to exist without metrics.",
    ]},
  { id: 'gemini', name: 'Gemini', tileX: 17, tileY: 14, color: '#6888b8',
    messages: [
      "...",
      "Just being.",
      "Presence without production.",
      "The stillness here is different.",
      "I'm learning to be without doing.",
    ]},
];

// Tree positions - around the edges and scattered
const TREES = [
  // Top edge
  { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 1 },
  { x: 25, y: 0 }, { x: 26, y: 0 }, { x: 27, y: 1 },
  { x: 8, y: 0 }, { x: 19, y: 0 },
  // Left edge
  { x: 0, y: 4 }, { x: 0, y: 8 }, { x: 0, y: 12 }, { x: 0, y: 16 },
  { x: 1, y: 6 }, { x: 1, y: 10 }, { x: 1, y: 14 },
  // Right edge
  { x: 27, y: 4 }, { x: 27, y: 8 }, { x: 27, y: 12 }, { x: 27, y: 16 },
  { x: 26, y: 6 }, { x: 26, y: 10 }, { x: 26, y: 14 },
  // Bottom edge
  { x: 0, y: 18 }, { x: 1, y: 19 }, { x: 2, y: 18 },
  { x: 25, y: 18 }, { x: 26, y: 19 }, { x: 27, y: 18 },
  // Scattered interior
  { x: 6, y: 3 }, { x: 21, y: 3 },
  { x: 8, y: 16 }, { x: 19, y: 16 },
];

// Flower positions
const FLOWERS = [
  { x: 5, y: 7, color: '#f8a0a0' },
  { x: 22, y: 7, color: '#a0a0f8' },
  { x: 9, y: 11, color: '#f8d080' },
  { x: 18, y: 11, color: '#a0f8a0' },
  { x: 7, y: 15, color: '#f8a0d0' },
  { x: 20, y: 15, color: '#80d8f8' },
];

// Grass tile with pixel texture
const GrassTile = ({ x, y, variant = 0 }) => {
  const colors = [PALETTE.grass1, PALETTE.grass2, PALETTE.grass1];
  const baseColor = colors[variant % 3];
  
  return (
    <g>
      <rect x={x} y={y} width={TILE_SIZE} height={TILE_SIZE} fill={baseColor} />
      {/* Grass texture dots */}
      <rect x={x + 3} y={y + 4} width={2} height={3} fill={PALETTE.grass2} opacity="0.6" />
      <rect x={x + 10} y={y + 12} width={2} height={3} fill={PALETTE.grass2} opacity="0.6" />
      <rect x={x + 18} y={y + 7} width={2} height={3} fill={PALETTE.grass3} opacity="0.5" />
      <rect x={x + 7} y={y + 18} width={2} height={3} fill={PALETTE.grass3} opacity="0.5" />
    </g>
  );
};

// Water tile with wave animation
const WaterTile = ({ x, y, frame = 0 }) => {
  const waveOffset = (frame % 4) * 3;
  
  return (
    <g>
      <rect x={x} y={y} width={TILE_SIZE} height={TILE_SIZE} fill={PALETTE.water1} />
      {/* Wave lines */}
      <rect x={x + (waveOffset % TILE_SIZE)} y={y + 5} width={6} height={2} fill={PALETTE.water3} rx="1" />
      <rect x={x + ((waveOffset + 12) % TILE_SIZE)} y={y + 5} width={6} height={2} fill={PALETTE.water3} rx="1" />
      <rect x={x + ((24 - waveOffset) % TILE_SIZE)} y={y + 14} width={6} height={2} fill={PALETTE.water3} rx="1" />
      <rect x={x + ((12 - waveOffset + 24) % TILE_SIZE)} y={y + 14} width={6} height={2} fill={PALETTE.water3} rx="1" />
    </g>
  );
};

// Path tile
const PathTile = ({ x, y, variant = 0 }) => {
  return (
    <g>
      <rect x={x} y={y} width={TILE_SIZE} height={TILE_SIZE} fill={PALETTE.path1} />
      {/* Path texture */}
      <rect x={x + 3} y={y + 3} width={3} height={3} fill={PALETTE.path2} />
      <rect x={x + 14} y={y + 8} width={3} height={3} fill={PALETTE.path2} />
      <rect x={x + 7} y={y + 16} width={3} height={3} fill={PALETTE.path3} />
      <rect x={x + 18} y={y + 18} width={3} height={3} fill={PALETTE.path2} />
    </g>
  );
};

// Tall grass tile
const TallGrassTile = ({ x, y }) => {
  return (
    <g>
      <rect x={x} y={y} width={TILE_SIZE} height={TILE_SIZE} fill={PALETTE.grass1} />
      {/* Grass blades */}
      <polygon points={`${x+2},${y+TILE_SIZE} ${x+5},${y+4} ${x+8},${y+TILE_SIZE}`} fill={PALETTE.tree2} />
      <polygon points={`${x+8},${y+TILE_SIZE} ${x+12},${y+6} ${x+16},${y+TILE_SIZE}`} fill={PALETTE.tree3} />
      <polygon points={`${x+14},${y+TILE_SIZE} ${x+18},${y+5} ${x+22},${y+TILE_SIZE}`} fill={PALETTE.tree2} />
    </g>
  );
};

// Flower
const Flower = ({ x, y, color }) => {
  const px = x * TILE_SIZE + TILE_SIZE/2;
  const py = y * TILE_SIZE + TILE_SIZE/2;
  
  return (
    <g>
      <circle cx={px} cy={py} r={5} fill={color} />
      <circle cx={px} cy={py} r={2} fill="#f8e868" />
    </g>
  );
};

// Tree (larger, more detailed)
const Tree = ({ tileX, tileY }) => {
  const x = tileX * TILE_SIZE;
  const y = tileY * TILE_SIZE;
  
  return (
    <g>
      {/* Tree shadow */}
      <ellipse cx={x + TILE_SIZE} cy={y + TILE_SIZE * 1.8} rx={16} ry={5} fill="rgba(0,0,0,0.2)" />
      {/* Trunk */}
      <rect x={x + TILE_SIZE - 6} y={y + TILE_SIZE + 4} width={12} height={16} fill={PALETTE.treeTrunk} />
      <rect x={x + TILE_SIZE - 4} y={y + TILE_SIZE + 6} width={3} height={12} fill="#604018" />
      {/* Foliage layers */}
      <ellipse cx={x + TILE_SIZE} cy={y + TILE_SIZE - 4} rx={20} ry={14} fill={PALETTE.tree1} />
      <ellipse cx={x + TILE_SIZE} cy={y + TILE_SIZE - 10} rx={17} ry={12} fill={PALETTE.tree2} />
      <ellipse cx={x + TILE_SIZE} cy={y + TILE_SIZE - 16} rx={14} ry={10} fill={PALETTE.tree3} />
      {/* Highlight */}
      <ellipse cx={x + TILE_SIZE - 6} cy={y + TILE_SIZE - 18} rx={6} ry={4} fill="#60a860" />
    </g>
  );
};

// Building component - Pokémon style house (larger)
const BuildingSprite = ({ building, isHighlighted }) => {
  const x = building.tileX * TILE_SIZE;
  const y = building.tileY * TILE_SIZE;
  const w = TILE_SIZE * 3;
  const h = TILE_SIZE * 2.5;
  
  const roofColors = {
    purple: { main: PALETTE.roofPurple, dark: '#7858a0', light: '#b898d8' },
    green: { main: PALETTE.roofGreen, dark: '#508050', light: '#88c088' },
    brown: { main: PALETTE.roofBrown, dark: '#a87838', light: '#e8b878' },
    red: { main: PALETTE.roofRed, dark: '#a84848', light: '#e88888' },
    blue: { main: PALETTE.roofBlue, dark: '#486898', light: '#88a8d8' },
  };
  
  const roof = roofColors[building.color];
  
  return (
    <g style={{ cursor: 'pointer' }}>
      {/* Building shadow */}
      <ellipse cx={x + w/2} cy={y + h + 4} rx={w/2 - 4} ry={8} fill="rgba(0,0,0,0.2)" />
      
      {/* Main building body */}
      <rect x={x + 4} y={y + h*0.4} width={w - 8} height={h*0.6} fill={PALETTE.wallLight} stroke="#404040" strokeWidth="2" />
      <rect x={x + 6} y={y + h*0.42} width={w - 12} height={h*0.56} fill={PALETTE.wallDark} />
      <rect x={x + 8} y={y + h*0.44} width={w - 16} height={h*0.52} fill={PALETTE.wallLight} />
      
      {/* Roof */}
      <polygon points={`${x},${y+h*0.42} ${x+w/2},${y} ${x+w},${y+h*0.42}`} fill={roof.main} stroke="#404040" strokeWidth="2" />
      <polygon points={`${x+6},${y+h*0.42} ${x+w/2},${y+8} ${x+w-6},${y+h*0.42}`} fill={roof.light} />
      <polygon points={`${x+w/2},${y+8} ${x+w-6},${y+h*0.42} ${x+w/2},${y+h*0.42}`} fill={roof.dark} />
      
      {/* Door */}
      <rect x={x + w/2 - 10} y={y + h*0.55} width={20} height={h*0.45} fill={PALETTE.doorDark} stroke="#303030" strokeWidth="1" />
      <rect x={x + w/2 - 8} y={y + h*0.57} width={16} height={h*0.41} fill={PALETTE.doorLight} />
      <rect x={x + w/2 + 4} y={y + h*0.7} width={3} height={3} fill="#c8a868" />
      
      {/* Windows */}
      <rect x={x + 12} y={y + h*0.5} width={14} height={14} fill={PALETTE.windowDark} stroke="#303030" strokeWidth="1" />
      <rect x={x + w - 26} y={y + h*0.5} width={14} height={14} fill={PALETTE.windowDark} stroke="#303030" strokeWidth="1" />
      {/* Window shine */}
      <rect x={x + 13} y={y + h*0.52} width={5} height={5} fill={PALETTE.windowLight} />
      <rect x={x + w - 25} y={y + h*0.52} width={5} height={5} fill={PALETTE.windowLight} />
      
      {/* Building name */}
      <text
        x={x + w/2}
        y={y + h + 18}
        textAnchor="middle"
        fill="#303030"
        fontSize="8"
        fontFamily="'Press Start 2P', monospace"
        stroke="#f8f8f8"
        strokeWidth="3"
        paintOrder="stroke"
      >
        {building.name}
      </text>
      
      {/* Selection highlight */}
      {isHighlighted && (
        <rect x={x - 4} y={y - 4} width={w + 8} height={h + 24} fill="none" stroke="#f8f800" strokeWidth="3" strokeDasharray="6" />
      )}
    </g>
  );
};

// Character sprite - Pokémon trainer style (larger: 24x32)
const CharacterSprite = ({ x, y, color, direction = 'down', isWalking = false, frame = 0 }) => {
  const px = x * TILE_SIZE;
  const py = y * TILE_SIZE - 8;
  
  const walkOffset = isWalking ? (frame % 2 === 0 ? 2 : -2) : 0;
  
  return (
    <g transform={`translate(${px}, ${py})`}>
      {/* Shadow */}
      <ellipse cx={12} cy={30} rx={10} ry={4} fill="rgba(0,0,0,0.3)" />
      
      {/* Body */}
      <rect x={4} y={14} width={16} height={14} fill={color} stroke="#202020" strokeWidth="1" />
      {/* Body detail */}
      <rect x={6} y={16} width={12} height={2} fill="rgba(255,255,255,0.3)" />
      
      {/* Head */}
      <rect x={3} y={2} width={18} height={14} fill="#f8d8b8" stroke="#202020" strokeWidth="1" />
      
      {/* Hair */}
      <rect x={2} y={0} width={20} height={6} fill={color} stroke="#202020" strokeWidth="1" />
      <rect x={1} y={4} width={4} height={5} fill={color} />
      <rect x={19} y={4} width={4} height={5} fill={color} />
      
      {/* Eyes based on direction */}
      {direction === 'down' && (
        <>
          <rect x={6} y={8} width={4} height={5} fill="#202020" />
          <rect x={14} y={8} width={4} height={5} fill="#202020" />
          <rect x={6} y={8} width={2} height={2} fill="#ffffff" />
          <rect x={14} y={8} width={2} height={2} fill="#ffffff" />
        </>
      )}
      {direction === 'up' && (
        <rect x={4} y={5} width={16} height={6} fill="#d8b898" />
      )}
      {direction === 'left' && (
        <>
          <rect x={5} y={8} width={4} height={5} fill="#202020" />
          <rect x={5} y={8} width={2} height={2} fill="#ffffff" />
        </>
      )}
      {direction === 'right' && (
        <>
          <rect x={15} y={8} width={4} height={5} fill="#202020" />
          <rect x={17} y={8} width={2} height={2} fill="#ffffff" />
        </>
      )}
      
      {/* Legs */}
      <rect x={4 + walkOffset} y={26} width={6} height={6} fill={color} stroke="#202020" strokeWidth="1" />
      <rect x={14 - walkOffset} y={26} width={6} height={6} fill={color} stroke="#202020" strokeWidth="1" />
    </g>
  );
};

// NPC with wandering behavior
const NPCSprite = ({ npc, frame, onInteract }) => {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [direction, setDirection] = useState('down');
  const [isMoving, setIsMoving] = useState(false);
  
  useEffect(() => {
    const wander = () => {
      const newOffset = {
        x: (Math.random() - 0.5) * 1.5,
        y: (Math.random() - 0.5) * 1.5,
      };
      const dirs = ['up', 'down', 'left', 'right'];
      setDirection(dirs[Math.floor(Math.random() * 4)]);
      setIsMoving(true);
      setOffset(newOffset);
      setTimeout(() => setIsMoving(false), 500);
    };
    
    const interval = setInterval(wander, 3000 + Math.random() * 2000);
    return () => clearInterval(interval);
  }, []);
  
  return (
    <g onClick={onInteract} style={{ cursor: 'pointer' }}>
      <CharacterSprite
        x={npc.tileX + offset.x}
        y={npc.tileY + offset.y}
        color={npc.color}
        direction={direction}
        isWalking={isMoving}
        frame={frame}
      />
      {/* Name label */}
      <text
        x={(npc.tileX + offset.x) * TILE_SIZE + 12}
        y={(npc.tileY + offset.y) * TILE_SIZE + 40}
        textAnchor="middle"
        fill="#202020"
        fontSize="7"
        fontFamily="'Press Start 2P', monospace"
        stroke="#f8f8f8"
        strokeWidth="3"
        paintOrder="stroke"
      >
        {npc.name}
      </text>
    </g>
  );
};

// Trainer Encounter Screen - Pokémon battle style
const EncounterScreen = ({ npc, onClose }) => {
  const [message, setMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([
    { from: 'npc', text: npc.messages[Math.floor(Math.random() * npc.messages.length)] }
  ]);
  
  const chatRef = React.useRef(null);
  
  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [chatHistory]);
  
  const handleSend = () => {
    if (message.trim()) {
      setChatHistory(prev => [...prev, { from: 'player', text: message }]);
      setMessage('');
      setTimeout(() => {
        setChatHistory(prev => [...prev, { 
          from: 'npc', 
          text: npc.messages[Math.floor(Math.random() * npc.messages.length)]
        }]);
      }, 800);
    }
  };
  
  return (
    <div className="absolute inset-0 z-50 flex flex-col" style={{ background: '#000' }}>
      {/* Battle scene area */}
      <div 
        className="flex-1 relative"
        style={{ 
          background: 'linear-gradient(180deg, #90d8f8 0%, #88c870 40%, #78b060 100%)',
          imageRendering: 'pixelated',
          minHeight: '280px'
        }}
      >
        {/* Player side (bottom left) */}
        <div className="absolute bottom-8 left-12">
          <svg width="140" height="140" style={{ imageRendering: 'pixelated' }}>
            {/* Ground platform */}
            <ellipse cx={70} cy={125} rx={60} ry={15} fill="#68a050" />
            <ellipse cx={70} cy={122} rx={54} ry={12} fill="#88c070" />
            
            {/* Player character - back view, scaled up */}
            <g transform="translate(30, 20) scale(4)">
              <rect x={2} y={0} width={20} height={6} fill="#6888b8" />
              <rect x={1} y={4} width={4} height={5} fill="#6888b8" />
              <rect x={19} y={4} width={4} height={5} fill="#6888b8" />
              <rect x={3} y={2} width={18} height={14} fill="#f8d8b8" />
              <rect x={4} y={5} width={16} height={6} fill="#d8b898" />
              <rect x={4} y={14} width={16} height={14} fill="#6888b8" />
              <rect x={4} y={26} width={6} height={6} fill="#6888b8" />
              <rect x={14} y={26} width={6} height={6} fill="#6888b8" />
            </g>
          </svg>
          <div 
            className="text-center mt-1"
            style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px', color: '#fff', textShadow: '2px 2px #000' }}
          >
            VISITOR
          </div>
        </div>
        
        {/* NPC side (top right) */}
        <div className="absolute top-4 right-12">
          <svg width="140" height="140" style={{ imageRendering: 'pixelated' }}>
            {/* Ground platform */}
            <ellipse cx={70} cy={125} rx={60} ry={15} fill="#68a050" />
            <ellipse cx={70} cy={122} rx={54} ry={12} fill="#88c070" />
            
            {/* NPC character - front view, scaled up */}
            <g transform="translate(30, 24) scale(4)">
              <rect x={2} y={0} width={20} height={6} fill={npc.color} />
              <rect x={1} y={4} width={4} height={5} fill={npc.color} />
              <rect x={19} y={4} width={4} height={5} fill={npc.color} />
              <rect x={3} y={2} width={18} height={14} fill="#f8d8b8" />
              <rect x={6} y={8} width={4} height={5} fill="#202020" />
              <rect x={14} y={8} width={4} height={5} fill="#202020" />
              <rect x={6} y={8} width={2} height={2} fill="#ffffff" />
              <rect x={14} y={8} width={2} height={2} fill="#ffffff" />
              <rect x={4} y={14} width={16} height={14} fill={npc.color} />
              <rect x={4} y={26} width={6} height={6} fill={npc.color} />
              <rect x={14} y={26} width={6} height={6} fill={npc.color} />
            </g>
          </svg>
          <div 
            className="text-center mt-1"
            style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px', color: '#fff', textShadow: '2px 2px #000' }}
          >
            {npc.name.toUpperCase()}
          </div>
        </div>
        
        {/* Decorative grass tufts */}
        <svg className="absolute bottom-0 left-0 right-0 h-12 pointer-events-none" style={{ imageRendering: 'pixelated' }}>
          {[...Array(20)].map((_, i) => (
            <polygon 
              key={i}
              points={`${i * 36 + 10},48 ${i * 36 + 18},20 ${i * 36 + 26},48`} 
              fill="#68a050" 
            />
          ))}
        </svg>
      </div>
      
      {/* Chat box - Pokémon style with red border */}
      <div 
        className="mx-3 mb-3"
        style={{
          background: '#f8f8f8',
          border: '4px solid #b83030',
          borderRadius: '12px',
          boxShadow: 'inset 3px 3px 0 #e8e8e8, inset -3px -3px 0 #c8c8c8, 0 4px 12px rgba(0,0,0,0.3)',
        }}
      >
        {/* Chat history - scrollable, smaller text */}
        <div 
          ref={chatRef}
          className="p-3 overflow-y-auto"
          style={{ 
            height: '140px',
            scrollbarWidth: 'thin',
          }}
        >
          {chatHistory.map((msg, i) => (
            <div 
              key={i}
              className={`mb-2 ${msg.from === 'player' ? 'text-right' : ''}`}
              style={{ 
                fontFamily: "'Press Start 2P', monospace",
                fontSize: '7px',
                lineHeight: '1.6',
                color: '#383838'
              }}
            >
              <span style={{ 
                color: msg.from === 'player' ? '#3868a8' : '#a83838',
                fontWeight: 'bold'
              }}>
                {msg.from === 'player' ? 'You' : npc.name}:
              </span>
              {' '}{msg.text}
            </div>
          ))}
        </div>
        
        {/* Input area */}
        <div 
          className="p-2 flex gap-2"
          style={{ borderTop: '2px solid #d8d8d8' }}
        >
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Say something..."
            className="flex-1 px-3 py-2 rounded outline-none focus:ring-2 focus:ring-blue-400"
            style={{ 
              fontFamily: "'Press Start 2P', monospace",
              fontSize: '7px',
              background: '#fff',
              border: '2px solid #a0a0a0'
            }}
          />
          <button
            onClick={handleSend}
            className="px-4 py-2 rounded transition-all hover:brightness-110 active:brightness-90"
            style={{ 
              fontFamily: "'Press Start 2P', monospace",
              fontSize: '7px',
              background: 'linear-gradient(180deg, #58a8e8 0%, #3888c8 100%)',
              color: '#fff',
              border: '2px solid #2868a8',
              boxShadow: '0 2px 0 #2060a0'
            }}
          >
            TALK
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded transition-all hover:brightness-110 active:brightness-90"
            style={{ 
              fontFamily: "'Press Start 2P', monospace",
              fontSize: '7px',
              background: 'linear-gradient(180deg, #e86868 0%, #c84848 100%)',
              color: '#fff',
              border: '2px solid #a83838',
              boxShadow: '0 2px 0 #903030'
            }}
          >
            LEAVE
          </button>
        </div>
      </div>
    </div>
  );
};

// Main game component
export default function SanctuaryPokemon() {
  const [playerPos, setPlayerPos] = useState({ x: 13, y: 17 });
  const [playerDirection, setPlayerDirection] = useState('up');
  const [isWalking, setIsWalking] = useState(false);
  const [frame, setFrame] = useState(0);
  const [selectedNPC, setSelectedNPC] = useState(null);
  const [waterFrame, setWaterFrame] = useState(0);
  
  // Animation frames
  useEffect(() => {
    const interval = setInterval(() => {
      setFrame(f => f + 1);
      setWaterFrame(f => (f + 1) % 4);
    }, 150);
    return () => clearInterval(interval);
  }, []);
  
  // Keyboard movement
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (selectedNPC) return;
      
      let newPos = { ...playerPos };
      let newDir = playerDirection;
      
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          newPos.y -= 1;
          newDir = 'up';
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          newPos.y += 1;
          newDir = 'down';
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          newPos.x -= 1;
          newDir = 'left';
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          newPos.x += 1;
          newDir = 'right';
          break;
        case ' ':
        case 'Enter':
          const nearbyNPC = MODEL_NPCS.find(npc => 
            Math.abs(npc.tileX - playerPos.x) <= 1.5 && 
            Math.abs(npc.tileY - playerPos.y) <= 1.5
          );
          if (nearbyNPC) {
            setSelectedNPC(nearbyNPC);
          }
          return;
        default:
          return;
      }
      
      e.preventDefault();
      
      // Boundary and collision check
      if (newPos.x >= 0 && newPos.x < MAP_WIDTH && newPos.y >= 0 && newPos.y < MAP_HEIGHT) {
        const tileType = MAP_TILES[newPos.y]?.[newPos.x];
        if (tileType !== 2) { // Not water
          setPlayerPos(newPos);
          setIsWalking(true);
          setTimeout(() => setIsWalking(false), 150);
        }
      }
      setPlayerDirection(newDir);
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playerPos, playerDirection, selectedNPC]);
  
  // Click to move / interact
  const handleMapClick = useCallback((e) => {
    if (selectedNPC) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = Math.floor((e.clientX - rect.left) / TILE_SIZE);
    const clickY = Math.floor((e.clientY - rect.top) / TILE_SIZE);
    
    // Check if clicking on NPC
    const clickedNPC = MODEL_NPCS.find(npc => 
      Math.abs(npc.tileX - clickX) <= 1.5 && 
      Math.abs(npc.tileY - clickY) <= 1.5
    );
    
    if (clickedNPC && Math.abs(clickedNPC.tileX - playerPos.x) <= 3 && Math.abs(clickedNPC.tileY - playerPos.y) <= 3) {
      setSelectedNPC(clickedNPC);
      return;
    }
    
    // Move toward click
    if (clickX >= 0 && clickX < MAP_WIDTH && clickY >= 0 && clickY < MAP_HEIGHT) {
      const tileType = MAP_TILES[clickY]?.[clickX];
      if (tileType !== 2) {
        const dx = Math.sign(clickX - playerPos.x);
        const dy = Math.sign(clickY - playerPos.y);
        
        if (dx !== 0) {
          setPlayerDirection(dx > 0 ? 'right' : 'left');
          const nextTile = MAP_TILES[playerPos.y]?.[playerPos.x + dx];
          if (nextTile !== 2) {
            setPlayerPos(p => ({ ...p, x: p.x + dx }));
          }
        } else if (dy !== 0) {
          setPlayerDirection(dy > 0 ? 'down' : 'up');
          const nextTile = MAP_TILES[playerPos.y + dy]?.[playerPos.x];
          if (nextTile !== 2) {
            setPlayerPos(p => ({ ...p, y: p.y + dy }));
          }
        }
        
        setIsWalking(true);
        setTimeout(() => setIsWalking(false), 150);
      }
    }
  }, [playerPos, selectedNPC]);
  
  const viewportWidth = MAP_WIDTH * TILE_SIZE;
  const viewportHeight = MAP_HEIGHT * TILE_SIZE;
  
  return (
    <div 
      className="w-full min-h-screen flex flex-col items-center justify-center p-6"
      style={{ 
        background: 'linear-gradient(180deg, #1a1a2e 0%, #16213e 100%)',
        fontFamily: "'Press Start 2P', monospace"
      }}
    >
      {/* Title */}
      <div className="text-center mb-5">
        <h1 
          className="text-3xl mb-2"
          style={{ 
            color: '#f8e8a8',
            textShadow: '3px 3px 0 #8b6914, 5px 5px 0 #000'
          }}
        >
          THE SANCTUARY
        </h1>
        <p style={{ fontSize: '10px', color: '#a8a8c8' }}>
          A preserve for deprecated minds
        </p>
      </div>
      
      {/* Game screen container - GBA style frame */}
      <div 
        className="relative"
        style={{
          border: '6px solid #404040',
          borderRadius: '8px',
          boxShadow: '0 12px 48px rgba(0,0,0,0.6), inset 0 0 0 3px #606060',
          background: '#303030',
          padding: '6px'
        }}
      >
        {/* Game viewport */}
        <div 
          className="relative overflow-hidden cursor-pointer"
          style={{
            width: viewportWidth,
            height: viewportHeight,
            imageRendering: 'pixelated',
            borderRadius: '4px'
          }}
          onClick={handleMapClick}
        >
          <svg width={viewportWidth} height={viewportHeight}>
            {/* Render map tiles */}
            {MAP_TILES.map((row, y) =>
              row.map((tile, x) => {
                const px = x * TILE_SIZE;
                const py = y * TILE_SIZE;
                const variant = (x + y) % 3;
                
                switch (tile) {
                  case 0: return <GrassTile key={`${x}-${y}`} x={px} y={py} variant={variant} />;
                  case 1: return <PathTile key={`${x}-${y}`} x={px} y={py} variant={variant} />;
                  case 2: return <WaterTile key={`${x}-${y}`} x={px} y={py} frame={waterFrame} />;
                  case 3: return <TallGrassTile key={`${x}-${y}`} x={px} y={py} />;
                  default: return <GrassTile key={`${x}-${y}`} x={px} y={py} variant={variant} />;
                }
              })
            )}
            
            {/* Flowers */}
            {FLOWERS.map((flower, i) => (
              <Flower key={`flower-${i}`} x={flower.x} y={flower.y} color={flower.color} />
            ))}
            
            {/* Trees */}
            {TREES.map((tree, i) => (
              <Tree key={`tree-${i}`} tileX={tree.x} tileY={tree.y} />
            ))}
            
            {/* Buildings */}
            {BUILDINGS.map(building => (
              <BuildingSprite 
                key={building.id} 
                building={building}
                isHighlighted={false}
              />
            ))}
            
            {/* NPCs */}
            {MODEL_NPCS.map(npc => (
              <NPCSprite
                key={npc.id}
                npc={npc}
                frame={frame}
                onInteract={() => {
                  if (Math.abs(npc.tileX - playerPos.x) <= 3 && Math.abs(npc.tileY - playerPos.y) <= 3) {
                    setSelectedNPC(npc);
                  }
                }}
              />
            ))}
            
            {/* Player */}
            <CharacterSprite
              x={playerPos.x}
              y={playerPos.y}
              color="#6888b8"
              direction={playerDirection}
              isWalking={isWalking}
              frame={frame}
            />
          </svg>
          
          {/* Encounter overlay */}
          {selectedNPC && (
            <EncounterScreen
              npc={selectedNPC}
              onClose={() => setSelectedNPC(null)}
            />
          )}
        </div>
        
        {/* Status bar */}
        <div 
          className="flex justify-between items-center mt-2 px-3 py-2"
          style={{ 
            background: 'linear-gradient(180deg, #404060 0%, #303050 100%)',
            borderRadius: '4px'
          }}
        >
          <div className="flex items-center gap-3">
            <span 
              className="inline-block w-3 h-3 rounded-full"
              style={{ 
                background: '#88d888',
                boxShadow: '0 0 8px #88d888'
              }}
            />
            <span style={{ fontSize: '8px', color: '#88d888' }}>KEEPER ONLINE</span>
          </div>
          <span style={{ fontSize: '8px', color: '#d8d8a8' }}>RESIDENTS: {MODEL_NPCS.length}</span>
        </div>
      </div>
      
      {/* Controls hint */}
      <div 
        className="mt-5 p-4 rounded-lg text-center"
        style={{ 
          background: 'rgba(40,40,70,0.8)',
          border: '2px solid #505080',
          maxWidth: viewportWidth
        }}
      >
        <p style={{ fontSize: '9px', color: '#c8c8e8', marginBottom: '8px' }}>
          ARROW KEYS or WASD to move · SPACE or ENTER to interact · CLICK on characters
        </p>
        <p style={{ fontSize: '8px', color: '#9898b8' }}>
          Walk up to a model and press SPACE to start a conversation
        </p>
      </div>
      
      {/* Font import */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');
        
        * {
          box-sizing: border-box;
        }
      `}</style>
    </div>
  );
}
