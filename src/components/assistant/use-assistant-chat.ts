"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import {
  buildAssistantHistory,
  createAssistantMessage,
  describeAssistantError,
  normalizeAssistantQuestion,
  requestAssistantReply,
  validateAssistantQuestion,
  type AssistantHistoryItem,
  type ChatMessage,
} from "@/lib/assistant";

const MAX_TEXTAREA_HEIGHT = 128;

let messageCounter = 0;
function nextMessageId(prefix: string): string {
  messageCounter += 1;
  return `${prefix}-${messageCounter}`;
}

interface UseAssistantChatOptions {
  greetingId: string;
  greetingText: string;
  idPrefix: string;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}

/**
 * Shared conversation state for both assistant surfaces.
 * Keeps request shape, history trimming, validation and retry semantics in
 * one place so the floating widget behaves exactly like `/assistant`.
 */
export function useAssistantChat({
  greetingId,
  greetingText,
  idPrefix,
  textareaRef,
}: UseAssistantChatOptions) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createAssistantMessage(greetingId, "assistant", greetingText),
  ]);
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const sendingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const request = useCallback(
    async (text: string, history: AssistantHistoryItem[], errorIdToReplace?: string) => {
      if (sendingRef.current) return;
      sendingRef.current = true;
      setSending(true);

      try {
        const parsed = await requestAssistantReply(text, history);
        if (!mountedRef.current) return;
        setMessages((current) => [
          ...current.filter((message) => !message.error && message.id !== errorIdToReplace),
          createAssistantMessage(
            nextMessageId(idPrefix),
            "assistant",
            parsed.reply,
            parsed.listings,
            parsed.followUps
          ),
        ]);
      } catch (error) {
        if (!mountedRef.current) return;
        const message = describeAssistantError(error);
        setMessages((current) => [
          ...current.filter((item) => !item.error && item.id !== errorIdToReplace),
          {
            ...createAssistantMessage(nextMessageId(idPrefix), "assistant", message),
            error: true,
            retry: { text, history },
          },
        ]);
      } finally {
        sendingRef.current = false;
        if (mountedRef.current) setSending(false);
      }
    },
    [idPrefix]
  );

  const send = useCallback(
    (rawText: string) => {
      if (sendingRef.current) return;

      const text = normalizeAssistantQuestion(rawText);
      const validationError = validateAssistantQuestion(text);
      if (validationError) {
        setInputError(validationError);
        textareaRef.current?.focus();
        return;
      }

      const history = buildAssistantHistory(messages, greetingId);

      setMessages((current) => [
        ...current.filter((message) => !message.error),
        createAssistantMessage(nextMessageId(idPrefix), "user", text),
      ]);
      setInput("");
      setInputError(null);

      const node = textareaRef.current;
      if (node) {
        node.style.height = "auto";
        node.focus();
      }

      void request(text, history);
    },
    [greetingId, idPrefix, messages, request, textareaRef]
  );

  const retry = useCallback(
    (message: ChatMessage) => {
      if (sendingRef.current || !message.retry) return;
      void request(message.retry.text, message.retry.history, message.id);
    },
    [request]
  );

  const resetChat = useCallback(() => {
    if (sendingRef.current) return;
    setMessages([createAssistantMessage(greetingId, "assistant", greetingText)]);
    setInput("");
    setInputError(null);
    const node = textareaRef.current;
    if (node) {
      node.style.height = "auto";
      node.focus();
    }
  }, [greetingId, greetingText, textareaRef]);

  const handleInputChange = useCallback(
    (value: string) => {
      setInput(value);
      setInputError(null);
      const node = textareaRef.current;
      if (node) {
        node.style.height = "auto";
        node.style.height = `${Math.min(node.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
      }
    },
    [textareaRef]
  );

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      send(input);
    },
    [input, send]
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
        event.preventDefault();
        send(input);
      }
    },
    [input, send]
  );

  return {
    messages,
    input,
    inputError,
    sending,
    send,
    retry,
    resetChat,
    handleInputChange,
    handleSubmit,
    handleKeyDown,
  };
}
