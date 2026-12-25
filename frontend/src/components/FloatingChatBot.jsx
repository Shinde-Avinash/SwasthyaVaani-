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
  disabled,
}) {
  const [open, setOpen] = useState(false);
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
          <div className="temple-card w-full h-full rounded-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 bg-gradient-to-r from-[#7A1C1C] to-[#C85A17] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <div>
                  <div className="text-sm font-bold leading-tight">
                    SwasthyaVaani Assistant
                  </div>
                  <div className="text-[10px] opacity-85">
                    Sarvam 105B + Saaras v4 · {langLabel}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="p-1 rounded-lg hover:bg-white/15 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto temple-scroll p-3 space-y-2.5 bg-[#FAF5EB]/70">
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
                        ? "bg-[#7A1C1C] text-white rounded-br-sm"
                        : "bg-[#FFFDF8] border border-[#C49A45]/45 text-[#1E1610] rounded-bl-sm shadow-sm"
                    }`}
                  >
                    <p>{m.content}</p>
                    {m.role === "assistant" && (
                      <button
                        type="button"
                        onClick={() => handleListen(m.content, idx)}
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#C85A17] hover:text-[#7A1C1C] transition-colors"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>{playingIdx === idx ? "Playing…" : "Listen"}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {(sending || isTranscribing) && (
                <div className="flex items-center gap-1.5 text-xs text-[#7A1C1C] px-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C85A17]" />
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
              className="p-2.5 border-t border-[#E4D1B0] bg-[#FFFDF8] flex items-center gap-1.5 shrink-0"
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
                className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-[#FAF5EB] border border-[#C49A45]/50 text-xs sm:text-sm text-[#1E1610] focus:outline-none focus:border-[#C85A17]"
              />
              <button
                type="button"
                disabled={sending || isTranscribing}
                onClick={toggleRecording}
                title={isRecording ? "Stop listening" : "Speak your question"}
                aria-label={isRecording ? "Stop recording" : "Start voice recording"}
                className={`p-2 rounded-lg border transition-all shrink-0 ${
                  isRecording
                    ? "bg-[#A62323] text-white border-[#A62323] animate-pulse"
                    : "bg-[#FDF6E7] text-[#7A1C1C] border-[#C49A45]/60 hover:bg-[#F7E8C8]"
                }`}
              >
                {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="submit"
                disabled={sending || isRecording || !input.trim()}
                className="p-2 rounded-lg bg-gradient-to-r from-[#7A1C1C] to-[#C85A17] text-white disabled:opacity-50 transition-opacity shrink-0"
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
        onClick={() => setOpen((v) => !v)}
        title="Ask SwasthyaVaani"
        aria-label="Ask SwasthyaVaani"
        className="no-print group fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 w-12 h-12 rounded-full bg-gradient-to-br from-[#7A1C1C] to-[#C85A17] text-white border-2 border-[#B8862D] shadow-lg hover:-translate-y-0.5 hover:shadow-xl transition-all flex items-center justify-center disabled:opacity-60"
      >
        {open ? (
          <X className="w-5 h-5" />
        ) : (
          <MessageCircle className="w-5 h-5" />
        )}
        <span className="pointer-events-none absolute right-14 px-2.5 py-1 rounded-lg bg-[#231C16] text-[#FFFDF8] text-xs font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
          Ask SwasthyaVaani
        </span>
      </button>
    </>,
    document.body
  );
}
