// ── Conversation History ──
// Maintains per-NPC message history for the session
// Prepended with system prompt on each API call (handled by llm-client)

import type { ConversationMessage } from '../../types/index.js';

const MAX_HISTORY = 20;

const conversations = new Map<string, ConversationMessage[]>();

/** Get conversation history for an NPC */
export function getHistory(npcId: string): ConversationMessage[] {
  return conversations.get(npcId) ?? [];
}

/** Add a message to an NPC's conversation history */
export function addMessage(npcId: string, role: 'user' | 'assistant', content: string): void {
  if (!conversations.has(npcId)) {
    conversations.set(npcId, []);
  }
  const history = conversations.get(npcId)!;
  history.push({ role, content });

  // Trim oldest messages to stay within limit
  while (history.length > MAX_HISTORY) {
    history.shift();
  }
}

/** Clear conversation history for an NPC */
export function clearHistory(npcId: string): void {
  conversations.delete(npcId);
}
