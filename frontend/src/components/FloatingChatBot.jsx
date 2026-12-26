import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, MessageCircle, Mic, Send, Sparkles, Square, Volume2, X } from "lucide-react";
import { LANGUAGES } from "./GopuramHeader";
import { getSarvamHeaders } from "../utils/apiKey";
import { useVoiceRecorder } from "../utils/useVoiceRecorder";

export default function FloatingChatBot({
  language,
  doctorGender = "male",
  onSttLatency,
  onToast,
  open,
  onOpenChange,
  disabled,
}) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [playingIdx, setPlayingIdx] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Namaste! Ask me any general health, nutrition, or SwasthyaVaani usage question in your chosen language.",
    },
  ]);
  const endRef = useRef(null);
  const replyAudioRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const langLabel =
    LANGUAGES.find((l) => l.code === language)?.label.split(" ")[0] || language;

  const sendTextMessage = async (rawText) => {
    const text = rawText.trim();
    if (!text || sending) return;

    const nextHistory = [...messages, { role: "user", content: text }];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: getSarvamHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          message: text,
          history: nextHistory.slice(-6),
          language,
          report_context: null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Chat request failed");
      }
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: err.message || "Sorry, I could not connect right now.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const { isRecording, isTranscribing, toggleRecording } = useVoiceRecorder({
    onTranscript: (transcript, ms) => {
      if (ms !== undefined) onSttLatency?.(ms);
      setInput(transcript);
      sendTextMessage(transcript);
    },
    onError: (msg) => onToast?.({ type: "error", message: msg }),
  });

  const handleListen = async (text, idx) => {
    if (playingIdx === idx && replyAudioRef.current) {
      replyAudioRef.current.pause();
      setPlayingIdx(null);
      return;
    }
    setPlayingIdx(idx);
    try {
      const res = await fetch("/api/tts/replay", {
        method: "POST",
        headers: getSarvamHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          text,
          language,
          voice_preset: "warm_doctor",
          doctor_gender: doctorGender,
        }),
      });
      if (!res.ok) throw new Error("TTS failed");
      const data = await res.json();
      if (replyAudioRef.current) {
        replyAudioRef.current.src = `data:${data.audio_mime_type};base64,${data.audio_base64}`;
        replyAudioRef.current.play().catch(() => setPlayingIdx(null));
      }
    } catch {
      setPlayingIdx(null);
    }
  };

  return createPortal(
    <>
      <audio
        ref={replyAudioRef}
        onEnded={() => setPlayingIdx(null)}
        className="hidden"
      />

      {open && (
        <div className="fixed inset-x-3 bottom-20 h-[65vh] max-h-[460px] sm:inset-x-auto sm:right-5 sm:w-[350px] sm:h-[440px] z-50 flex flex-col shadow-2xl rounded-2xl step-enter">
          <div className="temple-card w-full h-full rounded-2xl flex flex-col overflow-hidden bg-[var(--sv-card-bg)] border border-[var(--sv-border)]">
            <div className="px-4 py-2.5 bg-[var(--sv-card-bg)] border-b border-[var(--sv-border)] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[var(--sv-btn-green)] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold leading-tight text-[var(--sv-text-primary)]">
                    SwasthyaVaani Assistant
                  </div>
                  <div className="text-[11px] text-[var(--sv-text-accent-small)] font-medium">
                    Sarvam 105B + Saaras v4 · {langLabel}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close chat"
                className="p-1.5 rounded-full text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)] hover:bg-[var(--sv-card-subtle)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto temple-scroll p-3 space-y-2.5 bg-[var(--sv-card-bg)]">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] px-3 py-2 rounded-xl text-xs sm:text-sm leading-relaxed ${
                      m.role === "user"
                        ? "bg-[var(--sv-btn-green)] text-white rounded-br-sm shadow-sm"
                        : "bg-[var(--sv-card-subtle)] border border-[var(--sv-border)] text-[var(--sv-text-primary)] rounded-bl-sm"
                    }`}
                  >
                    <p>{m.content}</p>
                    {m.role === "assistant" && (
                      <button
                        type="button"
                        onClick={() => handleListen(m.content, idx)}
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sv-text-accent-small)] hover:text-[var(--sv-btn-green)] transition-colors"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>{playingIdx === idx ? "Playing…" : "Listen"}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {(sending || isTranscribing) && (
                <div className="flex items-center gap-1.5 text-xs text-[var(--sv-text-accent-small)] px-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--sv-text-accent)]" />
                  <span>{isTranscribing ? "Transcribing voice…" : "Thinking…"}</span>
                </div>
              )}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendTextMessage(input);
              }}
              className="p-2.5 border-t border-[var(--sv-border)] bg-[var(--sv-card-bg)] flex items-center gap-1.5 shrink-0"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isRecording
                    ? "Listening… click stop when done"
                    : `Ask or tap mic in ${langLabel}…`
                }
                className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-xs sm:text-sm text-[var(--sv-text-primary)] placeholder:text-[var(--sv-text-muted)] focus:outline-none focus:border-[var(--sv-btn-green)] focus:ring-2 focus:ring-[var(--sv-btn-green)]/20"
              />
              <button
                type="button"
                disabled={sending || isTranscribing}
                onClick={toggleRecording}
                title={isRecording ? "Stop listening" : "Speak your question"}
                aria-label={isRecording ? "Stop recording" : "Start voice recording"}
                className={`p-2 rounded-lg border transition-all shrink-0 ${
                  isRecording
                    ? "bg-[#DC2626] text-white border-[#DC2626] animate-pulse"
                    : "bg-[var(--sv-card-subtle)] text-[var(--sv-text-primary)] border-[var(--sv-border)] hover:border-[var(--sv-text-accent)] hover:text-[var(--sv-text-accent-small)]"
                }`}
              >
                {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="submit"
                disabled={sending || isRecording || !input.trim()}
                className="p-2 rounded-lg bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] active:bg-[var(--sv-btn-green-active)] text-white disabled:opacity-50 transition-colors shrink-0"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Persistent Bottom-Right Circular Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => onOpenChange(!open)}
        title="Ask SwasthyaVaani"
        aria-label="Ask SwasthyaVaani"
        className="no-print group fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 w-12 h-12 rounded-full bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] active:bg-[var(--sv-btn-green-active)] text-white ring-2 ring-white dark:ring-[#1E2E3A] shadow-lg hover:-translate-y-0.5 hover:shadow-xl transition-all flex items-center justify-center disabled:opacity-60"
      >
        {open ? (
          <X className="w-5 h-5 text-white" />
        ) : (
          <div className="relative flex items-center justify-center">
            <MessageCircle className="w-5 h-5 text-white" />
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--sv-text-accent)] ring-1 ring-white" />
          </div>
        )}
        <span className="pointer-events-none absolute right-14 px-2.5 py-1 rounded-lg bg-[var(--sv-card-bg)] border border-[var(--sv-border)] text-[var(--sv-text-primary)] text-xs font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
          Ask SwasthyaVaani
        </span>
      </button>
    </>,
    document.body
  );
}
