/**
 * Shared client-side helpers for the Bechedaw AI shopping assistant.
 *
 * Both the dedicated `/assistant` page and the floating chat widget send the
 * exact same POST /api/assistant request and normalise replies the same way.
 */

import type { ListingCardData } from "@/components/listings/listing-card";
import { API_URL, normalizeListingsPayload, toCardData } from "@/lib/api";

export const ASSISTANT_MAX_MESSAGE = 500;
export const ASSISTANT_MAX_HISTORY = 8;
export const ASSISTANT_MAX_FOLLOW_UPS = 3;

export const ASSISTANT_FULL_GREETING_ID = "greeting";
export const ASSISTANT_FULL_GREETING_TEXT =
  "Hi! I'm the Bechedaw shopping assistant. Tell me what you're looking for \u2014 a budget, a room, a use case \u2014 and I'll match it with live, admin-approved listings from verified sellers.";

export const ASSISTANT_FLOATING_GREETING_ID = "floating-greeting";
export const ASSISTANT_FLOATING_GREETING_TEXT =
  "Hi! I'm Bechedaw Assistant. Looking for something?";

/** Starter prompts shown in the floating widget before the first question. */
export const ASSISTANT_FLOATING_PROMPTS = [
  "Find phones under \u09F330,000.",
  "Find used laptops.",
  "Show me some great deals.",
  "How does buying on Bechedaw work?",
  "How can I become a seller?",
] as const;

const NETWORK_ERROR =
  "We couldn't reach the assistant. Check your connection and try again.";
const UNEXPECTED_REPLY =
  "The assistant sent an unexpected reply. Please try again in a moment.";

export interface AssistantHistoryItem {
  role: "user" | "assistant";
  content: string;
}

export interface AssistantReply {
  reply: string;
  listings: ListingCardData[];
  followUps: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  listings: ListingCardData[];
  followUps: string[];
  error?: boolean;
  retry?: { text: string; history: AssistantHistoryItem[] };
}

export class AssistantRequestError extends Error {}

export function createAssistantMessage(
  id: string,
  role: ChatMessage["role"],
  text: string,
  listings: ListingCardData[] = [],
  followUps: string[] = []
): ChatMessage {
  return { id, role, text, listings, followUps };
}

/** Mirrors how the dedicated assistant collapses and trims outgoing messages. */
export function normalizeAssistantQuestion(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

/** Client-side validation kept in sync with the server's assistant validator. */
export function validateAssistantQuestion(text: string): string | null {
  if (text.length < 2) {
    return "Tell us a little more \u2014 at least 2 characters.";
  }
  if (text.length > ASSISTANT_MAX_MESSAGE) {
    return "Keep your message under 500 characters.";
  }
  return null;
}

export function buildAssistantHistory(
  messages: ChatMessage[],
  greetingId: string
): AssistantHistoryItem[] {
  return messages
    .filter((message) => message.id !== greetingId && !message.error && message.text)
    .map((message) => ({ role: message.role, content: message.text }))
    .slice(-ASSISTANT_MAX_HISTORY);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function serverMessage(body: unknown): string {
  if (!isRecord(body)) return "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (message && message !== "Validation failed") return message;
  if (Array.isArray(body.errors)) {
    const first = body.errors.find(isRecord);
    if (first && typeof first.message === "string" && first.message.trim()) {
      return first.message.trim();
    }
  }
  return message;
}

function describeFailure(status: number, body: unknown): string {
  const fallback =
    status === 429
      ? "You're sending messages a little too quickly. Please wait a moment and try again."
      : status === 503
        ? "The shopping assistant isn't available right now. Please browse listings in the meantime."
        : status === 502
          ? "The shopping assistant couldn't reply just now. Please try again in a moment."
          : "Something went wrong while talking to the assistant. Please try again.";

  if (status === 400 || status === 429 || status === 502 || status === 503) {
    return serverMessage(body) || fallback;
  }
  return fallback;
}

function parseReply(body: unknown): AssistantReply | null {
  const root = isRecord(body) ? body : null;
  const data = root && isRecord(root.data) ? root.data : root;
  if (!data) return null;

  const reply = typeof data.reply === "string" ? data.reply.trim() : "";
  if (!reply) return null;

  const rawListings = Array.isArray(data.listings) ? data.listings : [];
  const { listings } = normalizeListingsPayload({ listings: rawListings });

  const seen = new Set<string>();
  const followUps: string[] = [];
  if (Array.isArray(data.followUps)) {
    for (const raw of data.followUps) {
      if (typeof raw !== "string") continue;
      const cleaned = raw.replace(/\s+/g, " ").trim();
      if (cleaned.length < 3 || cleaned.length > 90) continue;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      followUps.push(cleaned);
      if (followUps.length >= ASSISTANT_MAX_FOLLOW_UPS) break;
    }
  }

  return { reply, listings: listings.map(toCardData), followUps };
}

/**
 * Calls the existing POST /api/assistant endpoint.
 * Throws `AssistantRequestError` with a display-ready message on failure.
 */
export async function requestAssistantReply(
  text: string,
  history: AssistantHistoryItem[]
): Promise<AssistantReply> {
  const response = await fetch(`${API_URL}/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ message: text, history }),
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new AssistantRequestError(describeFailure(response.status, body));
  }
  const parsed = parseReply(body);
  if (!parsed) throw new AssistantRequestError(UNEXPECTED_REPLY);
  return parsed;
}

/** Maps any request failure to the user-facing assistant message. */
export function describeAssistantError(error: unknown): string {
  return error instanceof AssistantRequestError ? error.message : NETWORK_ERROR;
}
