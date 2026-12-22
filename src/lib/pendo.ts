/** Pendo Track Agent events for Kes. Calls are skipped when the Pendo agent isn't loaded. */

export const KES_AGENT_ID = "NDOGOBUxrIeBXbrmLAtZ1t8fXCA";

export type AgentEventType = "prompt" | "agent_response" | "user_reaction";

export interface AgentEventMetadata {
  conversationId: string;
  messageId: string;
  /** Message text, or one of "positive", "negative", "unreact", "retry" for reactions. */
  content: string;
  modelUsed?: string;
  suggestedPrompt?: boolean;
  toolsUsed?: string[];
  fileUploaded?: boolean;
}

declare global {
  // Extends the shared Pendo agent type in src/global.d.ts.
  interface PendoAgent {
    trackAgent?: (eventType: AgentEventType, metadata: object) => void;
  }
}

/** A unique id for a conversation or message. */
export function newTrackingId(prefix: string): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

export function trackKes(eventType: AgentEventType, metadata: AgentEventMetadata): void {
  if (typeof window === "undefined") return;
  try {
    window.pendo?.trackAgent?.(eventType, { agentId: KES_AGENT_ID, ...metadata });
  } catch (error) {
    console.error("Pendo trackAgent failed", error);
  }
}
