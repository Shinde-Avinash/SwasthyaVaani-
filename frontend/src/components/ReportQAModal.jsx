import React, { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Send, Sparkles, Square, Volume2, X } from "lucide-react";
import { TempleCard, ToranaArchHeader } from "./TempleMotifs";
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
}) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [playingIdx, setPlayingIdx] = useState(null);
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
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Q&A request failed");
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
          content: err.message || "Could not reach SwasthyaVaani right now.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const { isRecording, isTranscribing, toggleRecording } = useVoiceRecorder({
    onTranscript: (transcript) => {
      setInput(transcript);
      sendQuery(transcript);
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
      className="fixed inset-0 z-50 bg-[#36281F]/35 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Ask About This Report"
    >
      <audio
        ref={replyAudioRef}
        onEnded={() => setPlayingIdx(null)}
        className="hidden"
      />

      <TempleCard pillars className="max-w-2xl w-full h-[78vh] max-h-[580px] flex flex-col overflow-hidden shadow-2xl step-enter bg-[#FFFFFF] border border-[#D6E6EC]">
        {/* Clean White Header Matching Navbar */}
        <div className="px-5 py-3 bg-[#FFFFFF] border-b border-[#D6E6EC] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#089E26] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold leading-tight text-[#36281F]">
                Ask About This Report
              </h2>
              <p className="text-[11px] text-[#D67215] font-medium">
                Sarvam 105B + Saaras v4 · Voice & text Q&A in {langLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-[#6A584C] hover:text-[#36281F] hover:bg-[#F1F7FA] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick-Tap Starter Chips */}
        <div className="px-5 py-2.5 border-b border-[#D6E6EC] bg-[#FFFFFF] flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#D67215]">
            Quick Ask:
          </span>
          {STARTER_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={sending}
              onClick={() => sendQuery(chip)}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-[#FFFFFF] border border-[#D6E6EC] text-[#36281F] hover:border-[#089E26] hover:bg-[#EAF7ED] hover:text-[#067D1E] transition-colors"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto temple-scroll px-5 py-3.5 space-y-3 bg-[#FFFFFF]">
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
                    ? "bg-[#089E26] text-white rounded-br-sm shadow-sm"
                    : "bg-[#F1F7FA] border border-[#D6E6EC] text-[#36281F] rounded-bl-sm"
                }`}
              >
                <p>{m.content}</p>
                {m.role === "assistant" && (
                  <button
                    type="button"
                    onClick={() => handleListen(m.content, idx)}
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#D67215] hover:text-[#089E26] transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{playingIdx === idx ? "Playing…" : "Listen"}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
          {(sending || isTranscribing) && (
            <div className="flex items-center gap-2 text-xs text-[#D67215]">
              <Loader2 className="w-4 h-4 animate-spin text-[#EE8828]" />
              <span>
                {isTranscribing ? "Transcribing your voice…" : "Consulting your report…"}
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
          className="px-5 py-3 border-t border-[#D6E6EC] bg-[#FFFFFF] flex items-center gap-2 shrink-0"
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
            className="flex-1 px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#D6E6EC] text-sm text-[#36281F] placeholder:text-[#6A584C] focus:outline-none focus:border-[#089E26] focus:ring-2 focus:ring-[#089E26]/20"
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
                : "bg-[#F1F7FA] text-[#36281F] border-[#D6E6EC] hover:border-[#EE8828] hover:text-[#D67215]"
            }`}
          >
            {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <button
            type="submit"
            disabled={sending || isRecording || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#089E26] hover:bg-[#067D1E] active:bg-[#056A19] text-white text-sm font-semibold disabled:opacity-50 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>Ask</span>
          </button>
        </form>
      </TempleCard>
    </div>
  );
}
