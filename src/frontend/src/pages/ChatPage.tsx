import { useNavigate, useParams } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Flag,
  MessageCircle,
  Send,
  ShieldX,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Message } from "../backend";
import { useActor } from "../hooks/useActor";

const SCROLL_BOTTOM_THRESHOLD = 100;

export default function ChatPage() {
  const navigate = useNavigate();
  const { sessionId } = useParams({ from: "/chat/$sessionId" });
  const { actor } = useActor();

  const userId = localStorage.getItem("anonchat_userId") || "";

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [sendError, setSendError] = useState("");
  const [sessionActive, setSessionActive] = useState(true);
  const [strangerDisconnected, setStrangerDisconnected] = useState(false);
  const [otherId, setOtherId] = useState("");
  const [sending, setSending] = useState(false);
  const [reportPending, setReportPending] = useState(false);
  const [blockPending, setBlockPending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const msgIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isAtBottomRef = useRef(true);
  const sessionActiveRef = useRef(true);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const distFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    isAtBottomRef.current = distFromBottom < SCROLL_BOTTOM_THRESHOLD;
  };

  // Fetch messages
  const fetchMessages = useCallback(async () => {
    if (!actor || !sessionId || !userId) return;
    try {
      const result = await actor.getMessages(sessionId, userId);
      if (result.__kind__ === "ok") {
        setMessages(result.ok);
        if (isAtBottomRef.current) {
          setTimeout(scrollToBottom, 50);
        }
      }
    } catch {
      // Silently continue
    }
  }, [actor, sessionId, userId, scrollToBottom]);

  // Fetch session
  const fetchSession = useCallback(async () => {
    if (!actor || !sessionId || !userId) return;
    try {
      const result = await actor.getSession(sessionId, userId);
      if (result.__kind__ === "ok") {
        const session = result.ok;
        setSessionActive(session.active);
        sessionActiveRef.current = session.active;
        // Determine other user ID
        const other = session.user1 === userId ? session.user2 : session.user1;
        setOtherId(other);
        if (!session.active && sessionActiveRef.current) {
          setStrangerDisconnected(true);
          if (msgIntervalRef.current) clearInterval(msgIntervalRef.current);
          if (sessIntervalRef.current) clearInterval(sessIntervalRef.current);
        }
      }
    } catch {
      // Silently continue
    }
  }, [actor, sessionId, userId]);

  // Start polling on mount
  useEffect(() => {
    if (!actor || !sessionId || !userId) return;

    // Initial fetch
    fetchSession();
    fetchMessages();

    msgIntervalRef.current = setInterval(fetchMessages, 2000);
    sessIntervalRef.current = setInterval(fetchSession, 3000);

    return () => {
      if (msgIntervalRef.current) clearInterval(msgIntervalRef.current);
      if (sessIntervalRef.current) clearInterval(sessIntervalRef.current);
    };
  }, [actor, sessionId, userId, fetchMessages, fetchSession]);

  // Scroll to bottom on first load
  useEffect(() => {
    scrollToBottom();
  }, [scrollToBottom]);

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || !actor || !sessionId || !userId || sending) return;

    setSending(true);
    setSendError("");

    try {
      const result = await actor.sendMessage(sessionId, userId, text);
      if (result.__kind__ === "ok") {
        setInputText("");
        // Optimistic update + fetch
        await fetchMessages();
      } else {
        setSendError(
          result.err || "Message blocked. Please review your message.",
        );
      }
    } catch {
      setSendError("Failed to send. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleDisconnect = async () => {
    if (msgIntervalRef.current) clearInterval(msgIntervalRef.current);
    if (sessIntervalRef.current) clearInterval(sessIntervalRef.current);
    if (actor && sessionId && userId) {
      try {
        await actor.disconnect(sessionId, userId);
      } catch {
        // Continue regardless
      }
    }
    navigate({ to: "/" });
  };

  const handleReport = async () => {
    if (!actor || !userId || !otherId || reportPending) return;
    setReportPending(true);
    try {
      await actor.reportUser(userId, otherId);
      toast.success("User reported. Thank you for keeping AnonChat safe.");
    } catch {
      toast.error("Failed to report. Please try again.");
    } finally {
      setReportPending(false);
    }
  };

  const handleBlock = async () => {
    if (!actor || !userId || !otherId || blockPending) return;
    setBlockPending(true);
    try {
      await actor.blockUser(userId, otherId);
      await actor.disconnect(sessionId, userId);
      toast.success("User blocked and disconnected.");
      navigate({ to: "/" });
    } catch {
      toast.error("Failed to block user. Please try again.");
      setBlockPending(false);
    }
  };

  const formatTime = (ts: bigint) => {
    const date = new Date(Number(ts) / 1_000_000); // nanoseconds to ms
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "oklch(0.181 0.01 255.7)" }}
    >
      {/* Grid bg */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(oklch(0.324 0.027 261.6 / 0.06) 1px, transparent 1px),
            linear-gradient(90deg, oklch(0.324 0.027 261.6 / 0.06) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
      />

      {/* Chat panel wrapper */}
      <div className="relative z-10 flex flex-col min-h-screen max-w-5xl mx-auto w-full">
        {/* Header */}
        <header
          className="flex items-center gap-3 px-4 py-3 border-b"
          style={{
            background: "oklch(0.242 0.017 259.8 / 0.95)",
            borderColor: "oklch(0.324 0.027 261.6 / 0.4)",
            backdropFilter: "blur(12px)",
            position: "sticky",
            top: 0,
            zIndex: 20,
          }}
        >
          {/* Back button */}
          <button
            type="button"
            onClick={handleDisconnect}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5"
            style={{ color: "oklch(0.624 0.024 259.2)" }}
            title="Leave chat"
            data-ocid="chat.back.button"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {/* User info */}
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
            style={{
              background:
                "linear-gradient(135deg, oklch(0.562 0.25 282.5), oklch(0.627 0.2 266.1))",
              color: "white",
            }}
          >
            S
          </div>
          <div className="flex-1 min-w-0">
            <div
              className="text-sm font-semibold truncate"
              style={{ color: "oklch(0.945 0.01 261.8)" }}
            >
              Stranger
            </div>
            <div className="flex items-center gap-1 text-xs">
              {sessionActive ? (
                <>
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ background: "oklch(0.801 0.194 151.2)" }}
                  />
                  <span style={{ color: "oklch(0.801 0.194 151.2)" }}>
                    Connected
                  </span>
                </>
              ) : (
                <>
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ background: "oklch(0.645 0.169 23.1)" }}
                  />
                  <span style={{ color: "oklch(0.645 0.169 23.1)" }}>
                    Disconnected
                  </span>
                </>
              )}
              <span style={{ color: "oklch(0.624 0.024 259.2)" }}>
                · {sessionId.slice(0, 8)}...
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReport}
              disabled={reportPending || !sessionActive || !otherId}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: "oklch(0.834 0.141 85.4 / 0.1)",
                border: "1px solid oklch(0.834 0.141 85.4 / 0.3)",
                color: "oklch(0.834 0.141 85.4)",
              }}
              data-ocid="chat.report.button"
            >
              <Flag className="w-3 h-3" />
              <span className="hidden sm:inline">Report</span>
            </button>

            <button
              type="button"
              onClick={handleBlock}
              disabled={blockPending || !otherId}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: "oklch(0.645 0.169 23.1 / 0.1)",
                border: "1px solid oklch(0.645 0.169 23.1 / 0.4)",
                color: "oklch(0.645 0.169 23.1)",
              }}
              data-ocid="chat.block.button"
            >
              <ShieldX className="w-3 h-3" />
              <span className="hidden sm:inline">Block</span>
            </button>

            <button
              type="button"
              onClick={handleDisconnect}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{
                background: "oklch(0.645 0.169 23.1)",
                color: "white",
              }}
              data-ocid="chat.disconnect.button"
            >
              <X className="w-3 h-3" />
              <span className="hidden sm:inline">Disconnect</span>
            </button>
          </div>
        </header>

        {/* Messages area */}
        <div
          ref={messagesContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 py-4 space-y-3"
          style={{ minHeight: 0 }}
          data-ocid="chat.messages.panel"
        >
          {/* Session start indicator */}
          <div className="flex justify-center">
            <div
              className="px-4 py-1.5 rounded-full text-xs"
              style={{
                background: "oklch(0.288 0.024 261.1)",
                border: "1px solid oklch(0.324 0.027 261.6 / 0.5)",
                color: "oklch(0.624 0.024 259.2)",
              }}
            >
              Chat session started — be respectful!
            </div>
          </div>

          <AnimatePresence initial={false}>
            {messages.map((msg, idx) => {
              const isMe = msg.senderId === userId;
              const msgKey = `msg-${String(msg.timestamp)}-${idx}`;
              return (
                <motion.div
                  key={msgKey}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                  data-ocid={`chat.message.item.${idx + 1}`}
                >
                  <div className="max-w-xs sm:max-w-sm lg:max-w-md">
                    <div
                      className={`px-4 py-2.5 text-sm leading-relaxed ${
                        isMe
                          ? "bubble-me rounded-2xl rounded-tr-sm"
                          : "bubble-other rounded-2xl rounded-tl-sm"
                      }`}
                      style={{ color: "oklch(0.945 0.01 261.8)" }}
                    >
                      {msg.text}
                    </div>
                    <div
                      className={`text-xs mt-1 px-1 ${isMe ? "text-right" : "text-left"}`}
                      style={{ color: "oklch(0.624 0.024 259.2)" }}
                    >
                      {formatTime(msg.timestamp)}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* Empty state */}
          {messages.length === 0 && sessionActive && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-12 gap-3"
              data-ocid="chat.messages.empty_state"
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{
                  background: "oklch(0.562 0.25 282.5 / 0.1)",
                  border: "1px solid oklch(0.562 0.25 282.5 / 0.2)",
                }}
              >
                <MessageCircle
                  className="w-7 h-7"
                  style={{ color: "oklch(0.562 0.25 282.5)" }}
                />
              </div>
              <p
                className="text-sm font-medium"
                style={{ color: "oklch(0.945 0.01 261.8)" }}
              >
                Say hello!
              </p>
              <p
                className="text-xs text-center max-w-xs"
                style={{ color: "oklch(0.624 0.024 259.2)" }}
              >
                You've been matched with a stranger. Start the conversation!
              </p>
            </motion.div>
          )}

          {/* Stranger disconnected */}
          {strangerDisconnected && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center gap-4 py-8"
              data-ocid="chat.disconnected.panel"
            >
              <div
                className="px-4 py-2 rounded-full text-sm"
                style={{
                  background: "oklch(0.645 0.169 23.1 / 0.1)",
                  border: "1px solid oklch(0.645 0.169 23.1 / 0.3)",
                  color: "oklch(0.645 0.169 23.1)",
                }}
              >
                Stranger disconnected
              </div>
              <button
                type="button"
                onClick={() => navigate({ to: "/" })}
                className="anon-cta-btn px-6 py-2.5 rounded-xl text-white text-sm font-semibold"
                data-ocid="chat.find_new.button"
              >
                Find New Stranger
              </button>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div
          className="border-t px-4 py-3"
          style={{
            background: "oklch(0.242 0.017 259.8 / 0.95)",
            borderColor: "oklch(0.324 0.027 261.6 / 0.4)",
            backdropFilter: "blur(12px)",
          }}
        >
          {/* Send error */}
          <AnimatePresence>
            {sendError && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 mb-2 px-3 py-2 rounded-lg text-xs"
                style={{
                  background: "oklch(0.645 0.169 23.1 / 0.1)",
                  border: "1px solid oklch(0.645 0.169 23.1 / 0.3)",
                  color: "oklch(0.645 0.169 23.1)",
                }}
                data-ocid="chat.send.error_state"
              >
                <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                <span>{sendError}</span>
                <button
                  type="button"
                  onClick={() => setSendError("")}
                  className="ml-auto"
                >
                  <X className="w-3 h-3" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <textarea
                value={inputText}
                onChange={(e) => {
                  setInputText(e.target.value);
                  setSendError("");
                }}
                onKeyDown={handleKeyDown}
                placeholder={
                  sessionActive
                    ? "Type a message... (Enter to send)"
                    : "Chat ended"
                }
                disabled={!sessionActive || strangerDisconnected}
                rows={1}
                className="w-full px-4 py-3 rounded-xl text-sm resize-none anon-input transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ maxHeight: "120px", overflowY: "auto" }}
                data-ocid="chat.message.textarea"
              />
            </div>
            <button
              type="button"
              onClick={handleSend}
              disabled={
                !inputText.trim() ||
                sending ||
                !sessionActive ||
                strangerDisconnected
              }
              className="anon-cta-btn w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              data-ocid="chat.send.button"
            >
              <Send className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
