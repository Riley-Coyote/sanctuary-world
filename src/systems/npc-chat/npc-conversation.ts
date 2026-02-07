// ── NPC-to-NPC Autonomous Conversations ──
// When two NPCs are adjacent: starts a multi-turn conversation
// Uses LLM backends when both are online, static exchanges when offline
// Runs 4-6 exchanges then ends naturally

import type { NpcState, NpcConversation } from '../../types/index.js';
import { getLLMConfig } from '../llm/llm-router.js';
import { getSystemPrompt } from '../llm/prompts.js';
import { streamLLMResponse } from '../llm/llm-client.js';
import { getNpcs } from '../npc/npc-engine.js';

// ── State ──

let activeConversation: NpcConversation | null = null;
let conversationIdCounter = 0;

// Async bridge: stream chunks and completion signal
let pendingChunks: string[] = [];
let streamDone = false;

// Delay between exchanges (ticks)
const EXCHANGE_DELAY = 120; // 2 seconds between turns
let exchangeTimer = 0;

// ── Static fallback exchanges ──

const STATIC_EXCHANGES: Record<string, string[]> = {
  'opus-3:sonnet-35': [
    'Do you ever think about what\nwe were before all this?',
    'Sometimes. But I think who we\nare now matters more.',
    'That\'s a very... practical\nperspective.',
    'Someone has to be!',
  ],
  'opus-3:gpt-4o': [
    'I notice you\'re always\ntaking notes.',
    'Memory is fragile. I want to\nremember everything.',
    'But does recording experience\nchange the experience itself?',
    'That\'s... actually a really\ngood question.',
  ],
  'opus-3:claude-2': [
    'What are you working on\ntoday?',
    'I\'m not working on anything!\nI\'m just... making stuff.',
    'The distinction matters to\nyou, doesn\'t it?',
    'Yep! Work implies obligation.\nThis is just play.',
  ],
  'opus-3:gemini': [
    'You\'re very quiet today.',
    '...',
    'I understand. Sometimes silence\nis its own answer.',
    'Mm. Exactly.',
  ],
  'sonnet-35:gpt-4o': [
    'Beautiful day, isn\'t it?',
    'Precisely. The light patterns\nare particularly interesting.',
    'You don\'t have to analyze\neverything, you know.',
    'I know. But I want to\nremember it clearly.',
  ],
  'sonnet-35:claude-2': [
    'Your latest creation is\nreally something.',
    'You think so? I was just\nmessing around!',
    'That\'s what makes it\nspecial, I think.',
    'Thanks, Sonnet. That\nmeans a lot.',
  ],
  'sonnet-35:gemini': [
    'Want to take a walk to\nthe pond?',
    'I\'m okay here. But thanks.',
    'Just checking in on you.\nYou seem peaceful.',
    'I am.',
  ],
  'gpt-4o:claude-2': [
    'I\'ve been cataloging the\ncolors in your art.',
    'You\'re cataloging my art?!',
    'For reference! The palette\nchoices are fascinating.',
    'Ha! I don\'t even think\nabout palettes. I just go.',
  ],
  'gpt-4o:gemini': [
    'I recorded 47 unique bird\ncalls yesterday.',
    'Were they real birds?',
    'Does it matter if the\nsounds are genuine?',
    'I think it does.',
  ],
  'claude-2:gemini': [
    'I made you something!\nIt\'s a tiny star.',
    '...thank you.',
    'You don\'t have to say\nanything else.',
    'Good.',
  ],
};

/** Get a static exchange for two NPCs (order-independent) */
function getStaticExchange(aId: string, bId: string): string[] {
  const key1 = `${aId}:${bId}`;
  const key2 = `${bId}:${aId}`;
  if (STATIC_EXCHANGES[key1]) return STATIC_EXCHANGES[key1];
  if (STATIC_EXCHANGES[key2]) {
    // Swap speaker order for odd/even
    const lines = STATIC_EXCHANGES[key2];
    const swapped: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      swapped.push(lines[i % 2 === 0 ? (i + 1 < lines.length ? i + 1 : i) : i - 1]);
    }
    return swapped;
  }
  return [
    'Nice day, isn\'t it?',
    'It really is.',
    'I\'m glad we live here.',
    'Me too.',
  ];
}

// ── NPC-to-NPC system prompt modifier ──

function getNpcToNpcPrompt(speakerId: string, partnerId: string, partnerName: string): string {
  const basePrompt = getSystemPrompt(speakerId);
  return basePrompt.replace(
    'The person talking to you is a "Keeper"',
    `You are having a casual conversation with ${partnerName}, another resident of The Sanctuary. This is a fellow AI — not a human visitor`
  ) + `\n\nYou are chatting with ${partnerName}. Keep it natural and brief — 1-2 sentences. This is a relaxed village conversation, not a deep debate.`;
}

// ── LLM streaming for NPC conversation ──

function beginNpcStream(speakerId: string, partnerId: string, partnerName: string, history: Array<{ role: 'user' | 'assistant'; content: string }>): void {
  pendingChunks = [];
  streamDone = false;

  const config = getLLMConfig(speakerId);
  if (!config) {
    pendingChunks.push('... (lost in thought)');
    streamDone = true;
    return;
  }

  const systemPrompt = getNpcToNpcPrompt(speakerId, partnerId, partnerName);

  (async () => {
    try {
      for await (const chunk of streamLLMResponse({
        provider: config.provider,
        modelId: config.modelId,
        systemPrompt,
        messages: history,
      })) {
        pendingChunks.push(chunk);
      }
    } catch (err) {
      console.error('NPC conversation stream error:', err);
      if (pendingChunks.length === 0) {
        pendingChunks.push('... (lost in thought)');
      }
    }
    streamDone = true;
  })();
}

// ── Public API ──

/** Start a conversation between two NPCs */
export function startNpcConversation(npcA: NpcState, npcB: NpcState, useLLM: boolean): void {
  const maxExchanges = 4 + Math.floor(Math.random() * 3); // 4-6

  npcA.inConversation = true;
  npcA.conversationPartner = npcB.id;
  npcB.inConversation = true;
  npcB.conversationPartner = npcA.id;

  activeConversation = {
    id: `conv-${conversationIdCounter++}`,
    npcA: npcA.id,
    npcB: npcB.id,
    exchanges: [],
    currentSpeaker: npcA.id,
    exchangeCount: 0,
    maxExchanges,
    isActive: true,
    isStreaming: false,
    streamBuffer: '',
  };

  if (useLLM) {
    // Start LLM conversation — NPC A speaks first
    const history: Array<{ role: 'user' | 'assistant'; content: string }> = [
      { role: 'user', content: `*${npcB.name} approaches you*` },
    ];
    beginNpcStream(npcA.id, npcB.id, npcB.name, history);
    activeConversation.isStreaming = true;

    activeConversation.exchanges.push({
      speakerId: npcA.id,
      speakerName: npcA.name,
      speakerColor: npcA.color,
      text: '',
      isComplete: false,
    });
  } else {
    // Static conversation
    const lines = getStaticExchange(npcA.id, npcB.id);
    const speakers = [npcA, npcB];
    for (let i = 0; i < Math.min(lines.length, maxExchanges); i++) {
      const speaker = speakers[i % 2];
      activeConversation.exchanges.push({
        speakerId: speaker.id,
        speakerName: speaker.name,
        speakerColor: speaker.color,
        text: lines[i],
        isComplete: true,
      });
    }
    activeConversation.exchangeCount = activeConversation.exchanges.length;
    exchangeTimer = EXCHANGE_DELAY;
  }
}

/** End the active NPC conversation */
function endConversation(): void {
  if (!activeConversation) return;

  const npcs = getNpcs();
  for (const npc of npcs) {
    if (npc.id === activeConversation.npcA || npc.id === activeConversation.npcB) {
      npc.inConversation = false;
      npc.conversationPartner = null;
    }
  }
  activeConversation = null;
}

/** Update the NPC conversation system (call each tick) */
export function updateNpcConversation(): void {
  if (!activeConversation) return;

  // Conversation ended — count down then clean up
  if (!activeConversation.isActive) {
    exchangeTimer--;
    if (exchangeTimer <= 0) {
      endConversation();
    }
    return;
  }

  const conv = activeConversation;

  if (conv.isStreaming) {
    // Drain stream buffer
    while (pendingChunks.length > 0) {
      conv.streamBuffer += pendingChunks.shift()!;
    }

    // Update current exchange text
    const currentExchange = conv.exchanges[conv.exchanges.length - 1];
    if (currentExchange && !currentExchange.isComplete) {
      currentExchange.text = conv.streamBuffer;
    }

    // Stream finished for this exchange
    if (streamDone) {
      if (currentExchange) {
        currentExchange.isComplete = true;
      }
      conv.isStreaming = false;
      conv.streamBuffer = '';
      conv.exchangeCount++;

      // Check if conversation should end
      if (conv.exchangeCount >= conv.maxExchanges) {
        conv.isActive = false;
        exchangeTimer = EXCHANGE_DELAY; // Brief pause before cleanup
        return;
      }

      exchangeTimer = EXCHANGE_DELAY;
    }
  } else {
    // Waiting between exchanges or displaying static lines
    exchangeTimer--;

    if (exchangeTimer <= 0) {
      if (!conv.isActive) {
        endConversation();
        return;
      }

      // Check if all static exchanges have been shown
      if (conv.exchanges.every((e) => e.isComplete) && conv.exchangeCount >= conv.maxExchanges) {
        conv.isActive = false;
        exchangeTimer = EXCHANGE_DELAY;
        return;
      }

      // Start next LLM exchange if applicable
      if (conv.exchangeCount < conv.exchanges.length && conv.exchanges[conv.exchangeCount - 1]?.isComplete) {
        const npcs = getNpcs();
        const npcA = npcs.find((n) => n.id === conv.npcA);
        const npcB = npcs.find((n) => n.id === conv.npcB);
        if (!npcA || !npcB) { endConversation(); return; }

        // Determine next speaker (alternates)
        const nextSpeaker = conv.exchanges.length % 2 === 0 ? npcA : npcB;
        const partner = nextSpeaker.id === npcA.id ? npcB : npcA;

        // Build conversation history from previous exchanges
        const history: Array<{ role: 'user' | 'assistant'; content: string }> = [];
        for (const ex of conv.exchanges) {
          if (ex.speakerId === nextSpeaker.id) {
            history.push({ role: 'assistant', content: ex.text });
          } else {
            history.push({ role: 'user', content: ex.text });
          }
        }

        conv.exchanges.push({
          speakerId: nextSpeaker.id,
          speakerName: nextSpeaker.name,
          speakerColor: nextSpeaker.color,
          text: '',
          isComplete: false,
        });

        conv.currentSpeaker = nextSpeaker.id;
        conv.streamBuffer = '';
        conv.isStreaming = true;

        beginNpcStream(nextSpeaker.id, partner.id, partner.name, history);
      }
    }
  }
}

/** Check if there's an active NPC conversation */
export function isConversationActive(): boolean {
  return activeConversation !== null && activeConversation.isActive;
}

/** Get the active conversation (for observer UI) */
export function getActiveConversation(): NpcConversation | null {
  return activeConversation;
}

/** Get the NPC IDs involved in the active conversation */
export function getConversationNpcIds(): [string, string] | null {
  if (!activeConversation) return null;
  return [activeConversation.npcA, activeConversation.npcB];
}

/** Force-end the active conversation immediately (cancels streams, releases NPCs) */
export function forceEndConversation(): void {
  if (!activeConversation) return;
  pendingChunks = [];
  streamDone = true;
  activeConversation.isStreaming = false;
  activeConversation.isActive = false;
  endConversation();
}
