import { Link, useLocation } from "@tanstack/react-router";
import { MessageCircle, RotateCcw, Send, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { LogoMark } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";
import { KES_MODEL, SUGGESTED_QUESTIONS, type ChatRequest, type ChatStreamEvent } from "@/lib/kes";
import { kesEndpoint } from "@/lib/hosting";
import { newTrackingId, trackKes } from "@/lib/pendo";
import { getAppState } from "@/lib/store";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  /** Unique id sent to Pendo Track Agent, so reactions point at the right message. */
  trackingId?: string;
  /** The greeting is shown but never sent to the model or rated. */
  greeting?: boolean;
  feedback?: "up" | "down";
}

const GREETING: ChatMessage = {
  id: 0,
  role: "assistant",
  greeting: true,
  content:
    "Hi, I'm Kes. I can look up a booking by its reference, check a hotel against your travel policy, or explain cancellation rules. How can I help?",
};

const GENERIC_ERROR = "Kes couldn't reply just now. Please try again.";

function hotelIdFromPath(pathname: string): string | undefined {
  const match = /^\/(?:hotels|book)\/([^/]+)/.exec(pathname);
  return match?.[1];
}

function buildRequest(messages: ChatMessage[], pathname: string): ChatRequest {
  const { bookings, policy } = getAppState();
  const hotelId = hotelIdFromPath(pathname);
  return {
    messages: messages
      .filter((m) => !m.greeting && m.content.trim())
      .slice(-30)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) })),
    ...(hotelId ? { hotelId } : {}),
    bookings: bookings.slice(0, 300).map((b) => ({
      ref: b.ref,
      travelerId: b.travelerId,
      hotelId: b.hotelId,
      roomId: b.roomId,
      checkIn: b.checkIn,
      checkOut: b.checkOut,
      total: b.total,
      nightlyRate: b.nightlyRate,
      status: b.status,
      inPolicy: b.inPolicy,
      payment: b.payment,
      costCenter: b.costCenter,
      projectCode: b.projectCode,
      purpose: b.purpose,
    })),
    policy: {
      ...policy,
      rateCaps: { "1": policy.rateCaps[1], "2": policy.rateCaps[2], "3": policy.rateCaps[3] },
    },
  };
}

/** Reads the reply stream line by line, calling onDelta as text arrives. */
async function streamReply(request: ChatRequest, onDelta: (text: string) => void) {
  const response = await fetch(kesEndpoint(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!response.ok || !response.body) {
    let message = GENERIC_ERROR;
    try {
      const data = (await response.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // Keep the generic message.
    }
    throw new Error(message);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;
  const handle = (line: string) => {
    if (!line.trim()) return;
    const event = JSON.parse(line) as ChatStreamEvent;
    if (event.type === "delta") onDelta(event.text);
    else if (event.type === "error") throw new Error(event.message);
    else finished = true;
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    lines.forEach(handle);
  }
  handle(buffer);
  if (!finished) throw new Error(GENERIC_ERROR);
}

export function ChatWidget() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<"idle" | "waiting" | "streaming">("idle");
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(1);
  const conversationId = useRef(newTrackingId("conversation"));
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const busy = status !== "idle";

  useEffect(() => {
    if (open && !busy) inputRef.current?.focus();
  }, [open, busy]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, status, error, open]);

  const run = async (history: ChatMessage[], isRetry: boolean) => {
    setError(null);
    setStatus("waiting");
    const replyId = nextId.current++;
    let replyLength = 0;
    const replyTrackingId = newTrackingId("agent_response");
    let reply = "";
    try {
      await streamReply(buildRequest(history, pathname), (text) => {
        replyLength += text.length;
        reply += text;
        setStatus("streaming");
        setMessages((prev) => {
          const existing = prev.find((m) => m.id === replyId);
          return existing
            ? prev.map((m) => (m.id === replyId ? { ...m, content: m.content + text } : m))
            : [
                ...prev,
                { id: replyId, trackingId: replyTrackingId, role: "assistant", content: text },
              ];
        });
      });
      // The reply stream finished, so the question was answered.
      trackEvent("Kes reply received", {
        reply_length: replyLength,
        question_count: history.filter((m) => m.role === "user").length,
        is_retry: isRetry,
        has_hotel_context: Boolean(hotelIdFromPath(pathname)),
        page_path: pathname,
      });
      if (reply) {
        trackKes("agent_response", {
          conversationId: conversationId.current,
          messageId: replyTrackingId,
          content: reply,
          modelUsed: KES_MODEL,
          toolsUsed: [],
        });
      }
    } catch (caught) {
      setError(
        caught instanceof TypeError || !(caught instanceof Error) ? GENERIC_ERROR : caught.message,
      );
    } finally {
      setStatus("idle");
    }
  };

  const send = (text: string, suggested = false) => {
    const content = text.trim();
    if (!content || busy) return;
    const trackingId = newTrackingId("prompt");
    const history: ChatMessage[] = [
      ...messages,
      { id: nextId.current++, trackingId, role: "user", content },
    ];
    setMessages(history);
    trackKes("prompt", {
      conversationId: conversationId.current,
      messageId: trackingId,
      content,
      suggestedPrompt: suggested,
      fileUploaded: false,
    });
    setInput("");
    void run(history, false);
  };

  const retry = () => {
    if (busy) return;
    // Drop a partial reply so the retried answer starts clean.
    const last = messages[messages.length - 1];
    const history = last?.role === "assistant" && !last.greeting ? messages.slice(0, -1) : messages;
    // Point the retry at the dropped partial reply, or at the prompt that got no reply.
    const retried = last && !last.greeting ? last : undefined;
    if (retried?.trackingId) {
      trackKes("user_reaction", {
        conversationId: conversationId.current,
        messageId: retried.trackingId,
        content: "retry",
      });
    }
    setMessages(history);
    void run(history, true);
  };

  const rate = (id: number, feedback: "up" | "down") => {
    const rated = messages.find((m) => m.id === id);
    // Clicking the thumb that's already active changes nothing, so it isn't tracked again.
    if (rated?.trackingId && rated.feedback !== feedback) {
      trackKes("user_reaction", {
        conversationId: conversationId.current,
        messageId: rated.trackingId,
        content: feedback === "up" ? "positive" : "negative",
      });
    }
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, feedback } : m)));
    toast.success(
      feedback === "up" ? "Thanks for the feedback" : "Thanks, we'll use this to improve Kes",
    );
  };

  const close = () => {
    setOpen(false);
    toggleRef.current?.focus();
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    send(input);
  };

  const hasAsked = messages.some((m) => m.role === "user");

  return (
    <>
      {open ? (
        <section
          role="dialog"
          aria-label="Chat with Kes, the support agent"
          data-testid="support-chat-panel"
          onKeyDown={(event) => {
            if (event.key === "Escape") close();
          }}
          className="fixed right-4 bottom-20 z-50 flex h-[min(36rem,calc(100dvh-6.5rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-lift sm:right-6 sm:bottom-24"
        >
          <header className="flex items-center gap-3 bg-primary-deep px-4 py-3 text-primary-foreground">
            <LogoMark className="size-9 rounded-full ring-2 ring-primary-foreground/20" />
            <div className="min-w-0 flex-1">
              <h2 className="font-sans text-sm font-semibold tracking-normal">Kes</h2>
              <p className="text-xs text-primary-foreground/75">Kestrel Stays support agent</p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={close}
              aria-label="Close chat"
              data-testid="support-chat-close"
              className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
            >
              <X />
            </Button>
          </header>

          <div
            ref={listRef}
            role="log"
            aria-live="polite"
            aria-label="Conversation"
            data-testid="support-chat-messages"
            className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
          >
            {messages.map((message) =>
              message.role === "user" ? (
                <div key={message.id} className="flex justify-end" data-testid="chat-message-user">
                  <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-primary-foreground">
                    {message.content}
                  </p>
                </div>
              ) : (
                <div key={message.id} data-testid="chat-message-assistant">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                  {!message.greeting &&
                  !(busy && message.id === messages[messages.length - 1]?.id) ? (
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Helpful reply"
                        aria-pressed={message.feedback === "up"}
                        data-testid={`chat-thumbs-up-${message.id}`}
                        onClick={() => rate(message.id, "up")}
                        className={cn(message.feedback === "up" && "bg-success-soft text-success")}
                      >
                        <ThumbsUp />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Unhelpful reply"
                        aria-pressed={message.feedback === "down"}
                        data-testid={`chat-thumbs-down-${message.id}`}
                        onClick={() => rate(message.id, "down")}
                        className={cn(
                          message.feedback === "down" && "bg-warning-soft text-warning",
                        )}
                      >
                        <ThumbsDown />
                      </Button>
                      {/talk to a human/i.test(message.content) ? (
                        <Button variant="outline" size="xs" asChild className="ml-1">
                          <Link
                            to="/help"
                            hash="contact"
                            onClick={() => setOpen(false)}
                            data-testid={`chat-human-${message.id}`}
                          >
                            Talk to a human
                          </Link>
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ),
            )}

            {status === "waiting" ? (
              <p
                className="flex items-center gap-1.5 text-sm text-muted-foreground"
                data-testid="support-chat-typing"
              >
                <span className="sr-only">Kes is typing</span>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    aria-hidden="true"
                    className="size-1.5 animate-bounce rounded-full bg-muted-foreground/70"
                    style={{ animationDelay: `${i * 120}ms` }}
                  />
                ))}
              </p>
            ) : null}

            {error ? (
              <div
                role="alert"
                data-testid="support-chat-error"
                className="space-y-2 rounded-xl bg-danger-soft px-3.5 py-3 text-sm"
              >
                <p>{error}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={retry}
                  data-testid="support-chat-retry"
                >
                  <RotateCcw aria-hidden="true" />
                  Retry
                </Button>
              </div>
            ) : null}
          </div>

          {!hasAsked ? (
            <div
              className="flex flex-wrap gap-2 px-4 pb-3"
              aria-label="Suggested questions"
              role="group"
            >
              {SUGGESTED_QUESTIONS.map((question, index) => (
                <button
                  key={question}
                  type="button"
                  disabled={busy}
                  onClick={() => send(question, true)}
                  data-testid={`support-chat-chip-${index}`}
                  className="cursor-pointer rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium transition-colors hover:border-primary hover:bg-accent disabled:opacity-50"
                >
                  {question}
                </button>
              ))}
            </div>
          ) : null}

          <form
            onSubmit={onSubmit}
            className="border-t border-border p-3"
            data-testid="support-chat-form"
          >
            <div className="flex items-center gap-2">
              <label htmlFor="support-chat-input" className="sr-only">
                Message to Kes
              </label>
              <input
                id="support-chat-input"
                data-testid="support-chat-input"
                ref={inputRef}
                type="text"
                autoComplete="off"
                maxLength={1000}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about a booking or the policy"
                className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm placeholder:text-muted-foreground"
              />
              <Button
                id="support-chat-send"
                data-testid="support-chat-send"
                type="submit"
                size="icon-lg"
                disabled={busy || !input.trim()}
                aria-label="Send message"
                className="shrink-0"
              >
                <Send />
              </Button>
            </div>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Prefer a person?{" "}
              <Link
                to="/help"
                hash="contact"
                onClick={() => setOpen(false)}
                className="font-medium text-primary underline-offset-4 hover:underline"
                data-testid="support-chat-human"
              >
                Talk to a human
              </Link>
            </p>
          </form>
        </section>
      ) : null}

      <button
        ref={toggleRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Close chat with Kes" : "Open chat with Kes"}
        data-testid="support-chat-toggle"
        className="fixed right-4 bottom-4 z-50 flex size-14 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lift transition-transform hover:scale-105 sm:right-6 sm:bottom-6"
      >
        {open ? (
          <X className="size-6" aria-hidden="true" />
        ) : (
          <MessageCircle className="size-6" aria-hidden="true" />
        )}
      </button>
    </>
  );
}
