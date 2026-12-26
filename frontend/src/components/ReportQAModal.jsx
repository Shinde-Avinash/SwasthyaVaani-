import React, { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Mic, Send, ShieldAlert, Sparkles, Square, Volume2, X } from "lucide-react";
import { TempleCard } from "./TempleMotifs";
import { LANGUAGES } from "./GopuramHeader";
import { getSarvamHeaders } from "../utils/apiKey";
import { useVoiceRecorder } from "../utils/useVoiceRecorder";

const STARTER_CHIPS = [
  "Is anything urgent?",
  "What foods should I avoid?",
  "Explain my medicines simply",
];

export default function ReportQAModal({
  open,
  onClose,
  result,
  language,
  doctorGender = "male",
  onToast,
  onDictateLatency,
  onSttLatency,
}) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [playingIdx, setPlayingIdx] = useState(null);
  const [voiceEngine, setVoiceEngine] = useState("stt"); // "stt" | "dictate"
  const [messages, setMessages] = useState([]);
  const endRef = useRef(null);
  const replyAudioRef = useRef(null);

  useEffect(() => {
    if (open) {
      setMessages([
        {
          role: "assistant",
          content:
            "Namaste! I have read your uploaded report. Ask or speak any question about your values, medicines, diet, or next steps.",
        },
      ]);
    }
  }, [open, result]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const langLabel =
    LANGUAGES.find((l) => l.code === language)?.label.split(" ")[0] || language;

  const sendQuery = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const nextHistory = [...messages, { role: "user", content: trimmed }];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: getSarvamHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-6),
          language,
          report_context: result?.raw_extracted_text || result?.summary || "",
          session_id: result?.session_id || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Q&A request failed");
      }
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
          safetyNote: data.prism_safety_note,
          retrievedChunks: data.retrieved_chunks,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: err.message || "Could not reach SwasthyaVaani right now.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const getDictateExtras = useCallback(
    () => ({
      language_code: language,
      mode: "codemix",
      vocabulary_terms: JSON.stringify(result?.vocabulary_terms || []),
    }),
    [language, result?.vocabulary_terms]
  );

  const { isRecording, isTranscribing, toggleRecording } = useVoiceRecorder({
    endpoint: voiceEngine === "dictate" ? "/api/dictate" : "/api/stt",
    getExtraFormData: voiceEngine === "dictate" ? getDictateExtras : undefined,
    onTranscript: (transcript, ms) => {
      if (ms !== undefined) onSttLatency?.(ms);
      setInput(transcript);
      sendQuery(transcript);
    },
    onDictateResult: (data) => {
      if (data.dictate_ms !== undefined) onDictateLatency?.(data.dictate_ms);
      setInput(data.finished_text);
      sendQuery(data.finished_text);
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

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--sv-overlay-bg)] backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Ask About This Report"
    >
      <audio
        ref={replyAudioRef}
        onEnded={() => setPlayingIdx(null)}
        className="hidden"
      />

      <TempleCard pillars className="max-w-2xl w-full h-[78vh] max-h-[580px] flex flex-col overflow-hidden shadow-2xl step-enter">
        {/* Header */}
        <div className="px-5 py-3 bg-[var(--sv-card-bg)] border-b border-[var(--sv-border)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[var(--sv-btn-green)] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold leading-tight text-[var(--sv-text-primary)]">
                Ask About This Report
              </h2>
              <p className="text-[11px] text-[var(--sv-text-accent-small)] font-medium">
                Token Factory · EmbeddingGemma 2 · {langLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)] hover:bg-[var(--sv-card-subtle)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Starter Chips + STT vs Dictate Toggle */}
        <div className="px-5 py-2 border-b border-[var(--sv-border)] bg-[var(--sv-card-bg)] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--sv-text-accent-small)]">
              Quick Ask:
            </span>
            {STARTER_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={sending}
                onClick={() => sendQuery(chip)}
                className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-[var(--sv-text-primary)] hover:border-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-soft)] hover:text-[var(--sv-btn-green)] transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center bg-[var(--sv-card-subtle)] border border-[var(--sv-border)] rounded-full p-0.5 text-[10px] font-semibold">
            <button
              type="button"
              onClick={() => setVoiceEngine("stt")}
              className={`px-2 py-0.5 rounded-full transition-all ${
                voiceEngine === "stt"
                  ? "bg-[var(--sv-btn-green)] text-white"
                  : "text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)]"
              }`}
            >
              Raw STT (Saaras)
            </button>
            <button
              type="button"
              onClick={() => setVoiceEngine("dictate")}
              className={`px-2 py-0.5 rounded-full transition-all ${
                voiceEngine === "dictate"
                  ? "bg-[var(--sv-btn-green)] text-white"
                  : "text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)]"
              }`}
            >
              Smart Clean (Dictate)
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto temple-scroll px-5 py-3.5 space-y-3 bg-[var(--sv-card-bg)]">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[82%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-[var(--sv-btn-green)] text-white rounded-br-sm shadow-sm"
                    : "bg-[var(--sv-card-subtle)] border border-[var(--sv-border)] text-[var(--sv-text-primary)] rounded-bl-sm"
                }`}
              >
                <p>{m.content}</p>
                {m.safetyNote && (
                  <div className="mt-2 p-2 rounded-lg bg-[var(--sv-danger-bg)] border border-[var(--sv-danger-border)] text-xs text-[var(--sv-danger)] flex items-start gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{m.safetyNote}</span>
                  </div>
                )}
                {m.role === "assistant" && (
                  <div className="mt-1.5 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleListen(m.content, idx)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sv-text-accent-small)] hover:text-[var(--sv-btn-green)] transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{playingIdx === idx ? "Playing…" : "Listen"}</span>
                    </button>
                    {m.retrievedChunks > 0 && (
                      <span className="text-[10px] text-[var(--sv-text-muted)]">
                        Grounded in {m.retrievedChunks} report chunks
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          {(sending || isTranscribing) && (
            <div className="flex items-center gap-2 text-xs text-[var(--sv-text-accent-small)]">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--sv-text-accent)]" />
              <span>
                {isTranscribing
                  ? voiceEngine === "dictate"
                    ? "Running vocabulary-aware Dictate…"
                    : "Transcribing your voice…"
                  : "Consulting your report…"}
              </span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input with Mic Button */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuery(input);
          }}
          className="px-5 py-3 border-t border-[var(--sv-border)] bg-[var(--sv-card-bg)] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isRecording
                ? "Listening… click stop when done"
                : `Ask or tap mic (${voiceEngine === "dictate" ? "Dictate" : "Saaras"}) in ${langLabel}…`
            }
            className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-sm text-[var(--sv-text-primary)] placeholder:text-[var(--sv-text-muted)] focus:outline-none focus:border-[var(--sv-btn-green)] focus:ring-2 focus:ring-[var(--sv-btn-green)]/20"
          />
          <button
            type="button"
            disabled={sending || isTranscribing}
            onClick={toggleRecording}
            title={isRecording ? "Stop listening" : "Speak your question"}
            aria-label={isRecording ? "Stop recording" : "Start voice recording"}
            className={`p-2.5 rounded-xl border transition-all shrink-0 ${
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] active:bg-[var(--sv-btn-green-active)] text-white text-sm font-semibold disabled:opacity-50 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>Ask</span>
          </button>
        </form>
      </TempleCard>
    </div>
  );
}
