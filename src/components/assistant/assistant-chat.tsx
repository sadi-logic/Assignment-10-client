"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowUpRight,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import { ListingCard, type ListingCardData } from "@/components/listings/listing-card";
import { API_URL, normalizeListingsPayload, toCardData } from "@/lib/api";
import { fadeUpSmall, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";

const MAX_MESSAGE = 500;
const MAX_HISTORY = 8;
const MAX_FOLLOW_UPS = 3;
const GREETING_ID = "greeting";

const GREETING_TEXT =
  "Hi! I'm the Bechedaw shopping assistant. Tell me what you're looking for \u2014 a budget, a room, a use case \u2014 and I'll match it with live, admin-approved listings from verified sellers.";

/** Starter prompts that match items genuinely live in the catalogue right now. */
const STARTER_PROMPTS = [
  "Headphones under \u09F310,000",
  "A sofa for a small flat",
  "Laptop under \u09F370,000 for university",
  "Study desk in Dhaka",
] as const;

const CHIP_CLASS =
  "inline-flex items-center gap-1.5 rounded-full border border-brand-violet/25 bg-brand-cream px-3 py-1.5 text-left text-xs font-medium leading-snug text-brand-plum transition-colors hover:border-brand-violet/50 hover:bg-brand-lime/45 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet";

const NETWORK_ERROR =
  "We couldn't reach the assistant. Check your connection and try again.";
const UNEXPECTED_REPLY =
  "The assistant sent an unexpected reply. Please try again in a moment.";

interface AssistantHistoryItem {
  role: "user" | "assistant";
  content: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  listings: ListingCardData[];
  followUps: string[];
  error?: boolean;
  retry?: { text: string; history: AssistantHistoryItem[] };
}

interface AssistantReply {
  reply: string;
  listings: ListingCardData[];
  followUps: string[];
}

class AssistantRequestError extends Error {}

let messageCounter = 0;
function nextMessageId(): string {
  messageCounter += 1;
  return `msg-${messageCounter}`;
}

function createGreeting(): ChatMessage {
  return { id: GREETING_ID, role: "assistant", text: GREETING_TEXT, listings: [], followUps: [] };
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
      if (followUps.length >= MAX_FOLLOW_UPS) break;
    }
  }

  return { reply, listings: listings.map(toCardData), followUps };
}

export function AssistantChat() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createGreeting()]);
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const logRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const didMountRef = useRef(false);

  const scrollToLatest = useCallback(() => {
    const node = logRef.current;
    if (!node) return;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollTo({ top: node.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, []);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    scrollToLatest();
  }, [messages, sending, scrollToLatest]);

  const request = useCallback(
    async (text: string, history: AssistantHistoryItem[], errorIdToReplace?: string) => {
      setSending(true);
      try {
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

        setMessages((current) => [
          ...current.filter((message) => !message.error && message.id !== errorIdToReplace),
          {
            id: nextMessageId(),
            role: "assistant",
            text: parsed.reply,
            listings: parsed.listings,
            followUps: parsed.followUps,
          },
        ]);
      } catch (error) {
        const message = error instanceof AssistantRequestError ? error.message : NETWORK_ERROR;
        setMessages((current) => [
          ...current.filter((item) => !item.error && item.id !== errorIdToReplace),
          {
            id: nextMessageId(),
            role: "assistant",
            text: message,
            listings: [],
            followUps: [],
            error: true,
            retry: { text, history },
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    []
  );

  const send = (rawText: string) => {
    if (sending) return;
    const text = rawText.replace(/\s+/g, " ").trim();

    if (text.length < 2) {
      setInputError("Tell us a little more \u2014 at least 2 characters.");
      textareaRef.current?.focus();
      return;
    }
    if (text.length > MAX_MESSAGE) {
      setInputError("Keep your message under 500 characters.");
      textareaRef.current?.focus();
      return;
    }

    const history: AssistantHistoryItem[] = messages
      .filter((message) => message.id !== GREETING_ID && !message.error && message.text)
      .map((message) => ({ role: message.role, content: message.text }))
      .slice(-MAX_HISTORY);

    setMessages((current) => [
      ...current.filter((message) => !message.error),
      { id: nextMessageId(), role: "user", text, listings: [], followUps: [] },
    ]);
    setInput("");
    setInputError(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.focus();
    }
    void request(text, history);
  };

  const retry = (message: ChatMessage) => {
    if (sending || !message.retry) return;
    void request(message.retry.text, message.retry.history, message.id);
  };

  const resetChat = () => {
    if (sending) return;
    setMessages([createGreeting()]);
    setInput("");
    setInputError(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.focus();
    }
  };

  const handleInputChange = (value: string) => {
    setInput(value);
    if (inputError) setInputError(null);
    const node = textareaRef.current;
    if (node) {
      node.style.height = "auto";
      node.style.height = `${Math.min(node.scrollHeight, 128)}px`;
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send(input);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send(input);
    }
  };

  const showStarters = messages.length === 1 && !sending;

  return (
    <div className="flex h-[min(86vh,660px)] min-h-[500px] flex-col overflow-hidden rounded-[1.8rem] border border-brand-border bg-brand-surface shadow-[0_1px_2px_rgba(36,19,47,0.04),0_36px_72px_-44px_rgba(36,19,47,0.5)]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-brand-border bg-brand-cream/60 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-plum text-brand-lime"
            aria-hidden
          >
            <Sparkles className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-[15px] font-semibold tracking-[-0.01em] text-brand-plum">
              Bechedaw assistant
            </p>
            <p className="flex items-center gap-1.5 truncate text-[11px] text-brand-muted">
              <span className="size-1.5 shrink-0 rounded-full bg-brand-violet" aria-hidden />
              Live catalogue &middot; approved listings only
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={resetChat}
          disabled={sending}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-brand-border bg-brand-surface px-3 text-xs font-semibold text-brand-plum transition-colors hover:border-brand-plum/25 hover:bg-brand-cream disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
        >
          <RotateCcw className="size-3.5" aria-hidden />
          New chat
        </button>
      </div>

      {/* Conversation */}
      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label="Conversation with the Bechedaw shopping assistant"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5"
      >
        {messages.map((message) => (
          <ChatBubble
            key={message.id}
            message={message}
            sending={sending}
            onFollowUp={send}
            onRetry={retry}
          />
        ))}

        {sending ? <ThinkingBubble /> : null}

        {showStarters ? (
          <div className="sm:pl-11">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
              Try asking
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => send(prompt)}
                  className={CHIP_CLASS}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="border-t border-brand-border bg-brand-surface px-3.5 pb-3.5 pt-3 sm:px-5 sm:pb-4"
      >
        <label htmlFor="assistant-message" className="sr-only">
          Message the shopping assistant
        </label>
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            id="assistant-message"
            name="message"
            rows={1}
            value={input}
            onChange={(event) => handleInputChange(event.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={MAX_MESSAGE}
            placeholder={"e.g. Headphones under \u09F310,000 for my commute"}
            aria-invalid={Boolean(inputError)}
            aria-describedby={inputError ? "assistant-input-error" : "assistant-input-hint"}
            className="block max-h-32 min-h-[46px] w-full resize-none rounded-2xl border border-brand-border bg-brand-cream/60 px-3.5 py-3 text-base leading-snug text-brand-plum outline-none transition-[border-color,box-shadow,background-color] placeholder:text-brand-muted/80 focus:border-brand-violet/60 focus:bg-brand-surface focus:ring-3 focus:ring-brand-violet/15 sm:text-sm"
          />
          <button
            type="submit"
            disabled={sending || input.trim().length < 2}
            aria-label={sending ? "Sending message" : "Send message"}
            className="grid size-[46px] shrink-0 place-items-center rounded-2xl bg-brand-plum text-brand-cream transition-colors hover:bg-brand-plum/90 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
          >
            {sending ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <Send className="size-4" aria-hidden />
            )}
          </button>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          {inputError ? (
            <p
              id="assistant-input-error"
              role="alert"
              className="text-xs font-medium text-[#b42318]"
            >
              {inputError}
            </p>
          ) : (
            <p id="assistant-input-hint" className="text-[11px] leading-relaxed text-brand-muted">
              Enter sends &middot; Shift + Enter adds a new line
            </p>
          )}
          <p className="ml-auto font-mono text-[10px] font-semibold tabular-nums tracking-[0.08em] text-brand-muted">
            {input.length}/{MAX_MESSAGE}
          </p>
        </div>
      </form>
    </div>
  );
}

function ChatBubble({
  message,
  sending,
  onFollowUp,
  onRetry,
}: {
  message: ChatMessage;
  sending: boolean;
  onFollowUp: (text: string) => void;
  onRetry: (message: ChatMessage) => void;
}) {
  if (message.role === "user") {
    return (
      <motion.div
        variants={fadeUpSmall}
        initial="hidden"
        animate="visible"
        className="flex justify-end"
      >
        <div className="max-w-[88%] whitespace-pre-line break-words rounded-[1.25rem] rounded-br-md bg-brand-plum px-4 py-2.5 text-sm leading-relaxed text-brand-cream shadow-[0_14px_30px_-20px_rgba(36,19,47,0.75)]">
          {message.text}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={fadeUpSmall}
      initial="hidden"
      animate="visible"
      className="flex items-start gap-2.5 sm:gap-3"
    >
      <span
        className={cn(
          "mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl",
          message.error ? "bg-[#fef3f2] text-[#b42318]" : "bg-brand-plum text-brand-lime"
        )}
        aria-hidden
      >
        {message.error ? <AlertCircle className="size-4" /> : <Sparkles className="size-4" />}
      </span>

      <div className="min-w-0 flex-1 space-y-3">
        <div
          className={cn(
            "max-w-[94%] whitespace-pre-line break-words rounded-[1.25rem] rounded-tl-md border px-4 py-2.5 text-sm leading-relaxed",
            message.error
              ? "border-[#fecdca] bg-[#fef3f2] text-[#b42318]"
              : "border-brand-border bg-brand-cream/70 text-brand-plum"
          )}
        >
          {message.text}
          {message.error && message.retry ? (
            <div className="mt-2.5">
              <button
                type="button"
                onClick={() => onRetry(message)}
                disabled={sending}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#fecdca] bg-brand-surface px-3 py-1.5 text-xs font-semibold text-[#b42318] transition-colors hover:border-[#b42318]/40 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
              >
                <RefreshCw className="size-3.5" aria-hidden />
                Try again
              </button>
            </div>
          ) : null}
        </div>

        {message.listings.length > 0 ? (
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
              {message.listings.length === 1
                ? "Suggested listing"
                : `Suggested listings (${message.listings.length})`}
            </p>
            <motion.div
              variants={staggerContainer(0.06)}
              initial="hidden"
              animate="visible"
              className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              {message.listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </motion.div>
          </div>
        ) : null}

        {message.followUps.length > 0 ? (
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
              Ask next
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {message.followUps.map((followUp) => (
                <button
                  key={followUp}
                  type="button"
                  onClick={() => onFollowUp(followUp)}
                  disabled={sending}
                  className={CHIP_CLASS}
                >
                  {followUp}
                  <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}

function ThinkingBubble() {
  return (
    <div
      className="flex items-start gap-2.5 sm:gap-3"
      role="status"
      aria-label="Assistant is searching live listings"
    >
      <span
        className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-brand-plum text-brand-lime"
        aria-hidden
      >
        <Sparkles className="size-4" />
      </span>
      <div className="inline-flex items-center gap-2 rounded-[1.25rem] rounded-tl-md border border-brand-border bg-brand-cream/70 px-4 py-3 text-sm text-brand-muted">
        <span className="flex items-center gap-1" aria-hidden>
          <span className="size-1.5 rounded-full bg-brand-violet motion-safe:animate-pulse" />
          <span className="size-1.5 rounded-full bg-brand-violet [animation-delay:150ms] motion-safe:animate-pulse" />
          <span className="size-1.5 rounded-full bg-brand-violet [animation-delay:300ms] motion-safe:animate-pulse" />
        </span>
        Searching live listings&hellip;
      </div>
    </div>
  );
}
