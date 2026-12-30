"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type RefObject,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import {
  AlertCircle,
  ArrowUpRight,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Send,
  Tag,
  X,
} from "lucide-react";
import { AssistantListingCard } from "@/components/assistant/assistant-listing-card";
import { PriceTagLauncher, ThinkingPriceTags } from "@/components/assistant/tag-art";
import { useAssistantChat } from "@/components/assistant/use-assistant-chat";
import {
  ASSISTANT_FLOATING_GREETING_ID,
  ASSISTANT_FLOATING_GREETING_TEXT,
  ASSISTANT_FLOATING_PROMPTS,
  ASSISTANT_MAX_MESSAGE,
  type ChatMessage,
} from "@/lib/assistant";
import { fadeUpSmall, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";

const WIDGET_LAYOUT_ID = "bechedaw-assistant-shell";

/** Pages where a floating shopper chat would get in the way of a focused flow. */
const HIDDEN_PREFIXES = [
  "/login",
  "/register",
  "/assistant",
  "/checkout",
  "/dashboard",
  "/unauthorized",
] as const;

const LAYOUT_TRANSITION: Transition = {
  type: "spring",
  stiffness: 360,
  damping: 34,
  mass: 0.9,
};

const SAFE_AREA_STYLE = {
  "--widget-safe-top": "max(0.5rem, env(safe-area-inset-top))",
  "--widget-safe-right": "max(0.5rem, env(safe-area-inset-right))",
  "--widget-safe-bottom": "max(0.5rem, env(safe-area-inset-bottom))",
  "--widget-safe-left": "max(0.5rem, env(safe-area-inset-left))",
} as CSSProperties;

const CHIP_CLASS =
  "inline-flex max-w-full items-start gap-1 rounded-[0.85rem] border border-brand-violet/20 bg-brand-cream px-2.5 py-1.5 text-left text-[11.5px] font-medium leading-snug text-brand-plum transition-colors hover:border-brand-violet/45 hover:bg-brand-lime/45 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet";

function isWidgetHidden(pathname: string): boolean {
  return HIDDEN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

type AssistantChatController = ReturnType<typeof useAssistantChat>;

/**
 * Floating price-tag launcher + compact Bechedaw Assistant chat panel.
 * Mounted once in the root layout and hidden on focused flows.
 */
export function FloatingChatWidget() {
  const pathname = usePathname();
  const hidden = isWidgetHidden(pathname);
  const reduceMotion = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const shouldRestoreFocusRef = useRef(false);

  // Close on navigation while keeping the conversation state in this component.
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  const chat = useAssistantChat({
    greetingId: ASSISTANT_FLOATING_GREETING_ID,
    greetingText: ASSISTANT_FLOATING_GREETING_TEXT,
    idPrefix: "float-msg",
    textareaRef,
  });

  const openWidget = useCallback(() => {
    shouldRestoreFocusRef.current = false;
    setOpen(true);
  }, []);

  const closeWidget = useCallback((restoreFocus: boolean) => {
    shouldRestoreFocusRef.current = restoreFocus;
    setOpen(false);
  }, []);

  const handleClose = useCallback(() => closeWidget(true), [closeWidget]);
  const handleNavigate = useCallback(() => closeWidget(false), [closeWidget]);

  // Return focus to the launcher after its re-entry transition finishes.
  useEffect(() => {
    if (open || hidden || !shouldRestoreFocusRef.current) return;
    shouldRestoreFocusRef.current = false;
    const timer = window.setTimeout(
      () => launcherRef.current?.focus({ preventScroll: true }),
      reduceMotion ? 0 : 260
    );
    return () => window.clearTimeout(timer);
  }, [open, hidden, reduceMotion]);

  // Lock page scroll behind the nearly full-screen mobile panel only.
  useEffect(() => {
    if (!open) return;
    const media = window.matchMedia("(max-width: 639px)");
    let previousOverflow: string | null = null;

    const apply = () => {
      if (media.matches) {
        if (previousOverflow === null) {
          previousOverflow = document.body.style.overflow;
          document.body.style.overflow = "hidden";
        }
      } else if (previousOverflow !== null) {
        document.body.style.overflow = previousOverflow;
        previousOverflow = null;
      }
    };

    apply();
    media.addEventListener("change", apply);
    return () => {
      media.removeEventListener("change", apply);
      if (previousOverflow !== null) document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (hidden) return null;

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-0",
        open ? "z-[60] sm:z-40" : "z-40"
      )}
      style={SAFE_AREA_STYLE}
    >
      {/* No `initial={false}` here: descendants rely on mount animations for the
          idle swing and thinking tags, which AnimatePresence would otherwise block. */}
      <AnimatePresence>
        {open ? (
          <FloatingChatPanel
            key="panel"
            chat={chat}
            textareaRef={textareaRef}
            reduceMotion={Boolean(reduceMotion)}
            onClose={handleClose}
            onNavigate={handleNavigate}
          />
        ) : (
          <motion.div
            key="launcher"
            layoutId={WIDGET_LAYOUT_ID}
            transition={LAYOUT_TRANSITION}
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: {
                duration: reduceMotion ? 0 : 0.16,
                delay: reduceMotion ? 0 : 0.08,
              },
            }}
            exit={{ opacity: 0, transition: { duration: reduceMotion ? 0 : 0.12 } }}
            style={{ borderRadius: 18 }}
            className="pointer-events-auto absolute bottom-[calc(var(--widget-safe-bottom)+0.35rem)] right-[calc(var(--widget-safe-right)+0.35rem)] h-[88px] w-[64px] sm:bottom-6 sm:right-6"
          >
            <PriceTagLauncher buttonRef={launcherRef} onOpen={openWidget} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface FloatingChatPanelProps {
  chat: AssistantChatController;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  reduceMotion: boolean;
  onClose: () => void;
  onNavigate: () => void;
}

function FloatingChatPanel({
  chat,
  textareaRef,
  reduceMotion,
  onClose,
  onNavigate,
}: FloatingChatPanelProps) {
  const titleId = useId();
  const inputId = useId();
  const errorId = useId();
  const hintId = useId();

  const logRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const didMountLogRef = useRef(false);

  const scrollToLatest = useCallback(
    (behavior: ScrollBehavior) => {
      const node = logRef.current;
      if (!node) return;
      node.scrollTo({ top: node.scrollHeight, behavior });
    },
    []
  );

  useEffect(() => {
    if (!didMountLogRef.current) {
      didMountLogRef.current = true;
      scrollToLatest("auto");
      return;
    }
    scrollToLatest(reduceMotion ? "auto" : "smooth");
  }, [chat.messages, chat.sending, reduceMotion, scrollToLatest]);

  // Move focus into the panel; on touch devices focus the close button so the
  // on-screen keyboard does not immediately cover the welcome suggestions.
  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        const target = window.matchMedia("(pointer: fine)").matches
          ? textareaRef.current
          : closeButtonRef.current;
        target?.focus({ preventScroll: true });
      },
      reduceMotion ? 0 : 180
    );
    return () => window.clearTimeout(timer);
  }, [reduceMotion, textareaRef]);

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    onClose();
  };

  const showStarters = chat.messages.length === 1 && !chat.sending;

  return (
    <motion.div
      layoutId={WIDGET_LAYOUT_ID}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      transition={LAYOUT_TRANSITION}
      initial={{ opacity: 0 }}
      animate={{
        opacity: 1,
        transition: { duration: reduceMotion ? 0 : 0.18, delay: reduceMotion ? 0 : 0.05 },
      }}
      exit={{ opacity: 0, transition: { duration: reduceMotion ? 0 : 0.13 } }}
      style={{ borderRadius: 26 }}
      onKeyDown={handlePanelKeyDown}
      className="pointer-events-auto absolute bottom-[var(--widget-safe-bottom)] left-[var(--widget-safe-left)] right-[var(--widget-safe-right)] top-[var(--widget-safe-top)] flex flex-col overflow-hidden border border-brand-border bg-brand-surface shadow-[0_1px_2px_rgba(36,19,47,0.05),0_32px_80px_-38px_rgba(36,19,47,0.65)] sm:bottom-6 sm:left-auto sm:right-6 sm:top-auto sm:h-[min(660px,calc(100dvh-7rem))] sm:w-[400px] sm:max-w-[calc(100vw-3rem)]"
    >
      <motion.div
        className="flex min-h-0 flex-1 flex-col"
        initial={{ opacity: 0 }}
        animate={{
          opacity: 1,
          transition: {
            duration: reduceMotion ? 0 : 0.2,
            delay: reduceMotion ? 0 : 0.13,
          },
        }}
      >
        {/* Header */}
        <header className="flex shrink-0 items-center gap-2 border-b border-brand-border bg-brand-cream/60 px-3 py-3 sm:px-3.5">
          <span
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-lime text-brand-plum shadow-[0_2px_0_0_var(--brand-plum)] ring-1 ring-brand-plum/10"
            aria-hidden
          >
            <Tag className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id={titleId}
              className="truncate font-display text-[14.5px] font-semibold leading-tight tracking-[-0.015em] text-brand-plum"
            >
              Bechedaw Assistant
            </h2>
            <p className="truncate text-[10.5px] leading-snug text-brand-muted sm:text-[11px]">
              Let&apos;s find something worth buying.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={chat.resetChat}
              disabled={chat.sending}
              aria-label="Start a new chat"
              title="New chat"
              className="inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-full border border-brand-border bg-brand-surface px-2.5 text-[11px] font-semibold text-brand-plum transition-colors hover:border-brand-plum/25 hover:bg-brand-cream disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet sm:h-8 sm:min-w-0 sm:justify-start"
            >
              <RotateCcw className="size-3.5 sm:size-3" aria-hidden />
              <span className="hidden sm:inline">New chat</span>
            </button>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Minimize Bechedaw Assistant"
              title="Minimize"
              className="grid size-11 place-items-center rounded-full text-brand-muted transition-colors hover:border-brand-border hover:bg-brand-surface hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet sm:size-8"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </header>

        {/* Conversation */}
        <div
          ref={logRef}
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label="Conversation with Bechedaw Assistant"
          className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain bg-brand-surface px-3.5 py-4 sm:px-4"
        >
          {chat.messages.map((message) => (
            <FloatingMessage
              key={message.id}
              message={message}
              sending={chat.sending}
              onFollowUp={chat.send}
              onRetry={chat.retry}
              onNavigate={onNavigate}
            />
          ))}

          {chat.sending ? <ThinkingPriceTags /> : null}

          {showStarters ? (
            <div className="pl-[38px]">
              <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                Try asking
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ASSISTANT_FLOATING_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => chat.send(prompt)}
                    disabled={chat.sending}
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
          onSubmit={chat.handleSubmit}
          noValidate
          className="shrink-0 border-t border-brand-border bg-brand-surface px-3 pb-2.5 pt-2.5 sm:px-3.5"
        >
          <label htmlFor={inputId} className="sr-only">
            Message Bechedaw Assistant
          </label>
          <div className="flex items-end gap-2">
            <textarea
              ref={textareaRef}
              id={inputId}
              name="message"
              rows={1}
              value={chat.input}
              onChange={(event) => chat.handleInputChange(event.target.value)}
              onKeyDown={chat.handleKeyDown}
              maxLength={ASSISTANT_MAX_MESSAGE}
              placeholder="Ask about a product or budget..."
              aria-invalid={Boolean(chat.inputError)}
              aria-describedby={chat.inputError ? errorId : hintId}
              className="block max-h-28 min-h-[44px] w-full resize-none rounded-2xl border border-brand-border bg-brand-cream/60 px-3 py-2.5 text-base leading-snug text-brand-plum outline-none transition-[border-color,box-shadow,background-color] placeholder:text-brand-muted/80 focus:border-brand-violet/60 focus:bg-brand-surface focus:ring-3 focus:ring-brand-violet/15 sm:text-[13px]"
            />
            <button
              type="submit"
              disabled={chat.sending || chat.input.trim().length < 2}
              aria-label={chat.sending ? "Sending message" : "Send message"}
              className="grid size-[44px] shrink-0 place-items-center rounded-2xl bg-brand-plum text-brand-lime transition-colors hover:bg-brand-plum/90 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
            >
              {chat.sending ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Send className="size-4" aria-hidden />
              )}
            </button>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            {chat.inputError ? (
              <p id={errorId} role="alert" className="text-[11px] font-medium text-[#b42318]">
                {chat.inputError}
              </p>
            ) : (
              <p id={hintId} className="text-[10.5px] leading-relaxed text-brand-muted">
                Enter sends &middot; Shift + Enter adds a new line
              </p>
            )}
            <p className="ml-auto font-mono text-[9.5px] font-semibold tabular-nums tracking-[0.08em] text-brand-muted">
              {chat.input.length}/{ASSISTANT_MAX_MESSAGE}
            </p>
          </div>
        </form>

        {/* Full-page link */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-brand-border/70 bg-brand-cream/50 px-3.5 py-2 text-[10.5px] text-brand-muted">
          <span className="truncate">Live, approved listings only</span>
          <Link
            href="/assistant"
            className="inline-flex shrink-0 items-center gap-1 rounded-full font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
          >
            Full assistant
            <ArrowUpRight className="size-3" aria-hidden />
          </Link>
        </div>
      </motion.div>
    </motion.div>
  );
}

interface FloatingMessageProps {
  message: ChatMessage;
  sending: boolean;
  onFollowUp: (text: string) => void;
  onRetry: (message: ChatMessage) => void;
  onNavigate: () => void;
}

function FloatingMessage({
  message,
  sending,
  onFollowUp,
  onRetry,
  onNavigate,
}: FloatingMessageProps) {
  if (message.role === "user") {
    return (
      <motion.div
        variants={fadeUpSmall}
        initial="hidden"
        animate="visible"
        className="flex justify-end"
      >
        <div className="max-w-[88%] whitespace-pre-line break-words rounded-[1.15rem] rounded-br-md bg-brand-plum px-3.5 py-2.5 text-[13px] leading-relaxed text-brand-cream shadow-[0_14px_30px_-20px_rgba(36,19,47,0.75)]">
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
      className="flex items-start gap-2.5"
    >
      <span
        className={cn(
          "mt-0.5 grid size-7 shrink-0 place-items-center rounded-[0.65rem]",
          message.error ? "bg-[#fef3f2] text-[#b42318]" : "bg-brand-plum text-brand-lime"
        )}
        aria-hidden
      >
        {message.error ? <AlertCircle className="size-3.5" /> : <Tag className="size-3.5" />}
      </span>

      <div className="min-w-0 flex-1 space-y-2.5">
        <div
          className={cn(
            "max-w-[94%] whitespace-pre-line break-words rounded-[1.15rem] rounded-tl-md border px-3.5 py-2.5 text-[13px] leading-relaxed",
            message.error
              ? "border-[#fecdca] bg-[#fef3f2] text-[#b42318]"
              : "border-brand-border bg-brand-cream/70 text-brand-plum"
          )}
        >
          {message.text}
          {message.error && message.retry ? (
            <div className="mt-2">
              <button
                type="button"
                onClick={() => onRetry(message)}
                disabled={sending}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#fecdca] bg-brand-surface px-2.5 py-1.5 text-[11px] font-semibold text-[#b42318] transition-colors hover:border-[#b42318]/40 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
              >
                <RefreshCw className="size-3" aria-hidden />
                Try again
              </button>
            </div>
          ) : null}
        </div>

        {message.listings.length > 0 ? (
          <div>
            <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
              {message.listings.length === 1
                ? "Suggested listing"
                : `Suggested listings (${message.listings.length})`}
            </p>
            <motion.div
              variants={staggerContainer(0.08)}
              initial="hidden"
              animate="visible"
              className="mt-2 space-y-2"
            >
              {message.listings.map((listing) => (
                <AssistantListingCard
                  key={listing.id}
                  listing={listing}
                  onNavigate={onNavigate}
                />
              ))}
            </motion.div>
          </div>
        ) : null}

        {message.followUps.length > 0 ? (
          <div>
            <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
              Ask next
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {message.followUps.map((followUp) => (
                <button
                  key={followUp}
                  type="button"
                  onClick={() => onFollowUp(followUp)}
                  disabled={sending}
                  className={CHIP_CLASS}
                >
                  {followUp}
                  <ArrowUpRight className="size-3 shrink-0" aria-hidden />
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}
