import React, { useMemo, useRef, useState } from "react";
import {
  Activity,
  Check,
  Download,
  FlaskConical,
  Loader2,
  Play,
  Sliders,
  Sparkles,
} from "lucide-react";
import { TempleCard, ToranaArchHeader } from "./TempleMotifs";
import { getSarvamHeaders } from "../utils/apiKey";

const ISSUE_TAGS = [
  "Mispronounced medicine",
  "Wrong digit stress",
  "Unit (mg/dL) phrasing",
  "Code-mix transition",
  "Latency spike",
  "Robotic tone",
];

export default function BetaTesterLab({
  result,
  language,
  voicePreset,
  sttMs,
  dictateMs,
  translateMs,
}) {
  const replayAudioRef = useRef(null);
  const [replayingToken, setReplayingToken] = useState(null);
  const [compareGender, setCompareGender] = useState("male");
  const [customPhrase, setCustomPhrase] = useState(
    "Tab. Glycomet-GP 1 (1-0-1) khane ke 15 minute PEHLE leni hai, 118 mg/dL sugar ke liye."
  );
  const [replayInfo, setReplayInfo] = useState(null);

  const [ratings, setRatings] = useState({
    naturalness: 5,
    emotional_tone: 5,
    emphasis_accuracy: 4,
    indian_pronunciation: 5,
  });
  const [issueTags, setIssueTags] = useState([]);
  const [notes, setNotes] = useState("");
  const [exporting, setExporting] = useState(false);

  const latencyItems = useMemo(() => {
    if (!result?.telemetry) return [];
    const t = result.telemetry;
    const items = [
      { label: "Document AI", ms: t.doc_ai_ms, model: t.model_versions?.document_ai },
      { label: "Prism", ms: t.prism_ms, model: t.model_versions?.prism },
      { label: "Sarvam 105B", ms: t.llm_ms, model: t.model_versions?.llm },
      { label: "Bulbul TTS", ms: t.tts_ms, model: t.model_versions?.tts },
    ].filter((x) => x.ms !== null && x.ms !== undefined);

    if (sttMs !== null && sttMs !== undefined) {
      items.push({ label: "Saaras STT", ms: sttMs, model: t.model_versions?.stt || "saaras:v4" });
    }
    if (dictateMs !== null && dictateMs !== undefined) {
      items.push({ label: "Dictate", ms: dictateMs, model: "dictate" });
    }
    if (translateMs !== null && translateMs !== undefined) {
      items.push({ label: "Translate", ms: translateMs, model: "mayura / translate" });
    }
    return items;
  }, [result, sttMs, dictateMs, translateMs]);

  const handleReplay = async (text, tokenKey) => {
    setReplayingToken(tokenKey);
    try {
      const res = await fetch("/api/tts/replay", {
        method: "POST",
        headers: getSarvamHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          text,
          language,
          voice_preset: voicePreset,
          doctor_gender: compareGender,
        }),
      });
      if (!res.ok) throw new Error("TTS replay failed");
      const data = await res.json();
      setReplayInfo({
        tokenKey,
        tts_ms: data.tts_ms,
        model_used: data.model_used,
        gender: compareGender,
      });
      if (replayAudioRef.current) {
        replayAudioRef.current.src = `data:${data.audio_mime_type};base64,${data.audio_base64}`;
        replayAudioRef.current.play().catch(() => {});
      }
    } catch (err) {
      console.error(err);
    } finally {
      setReplayingToken(null);
    }
  };

  const toggleTag = (tag) => {
    setIssueTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleExport = async (format) => {
    if (!result) return;
    setExporting(true);
    try {
      const res = await fetch("/api/feedback/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format,
          language,
          voice_preset: voicePreset,
          report_title:
            result.report_type === "prescription"
              ? "Indian Prescription Analysis"
              : "Indian Lab Report Analysis",
          telemetry: {
            ...result.telemetry,
            stt_ms: sttMs ?? result.telemetry?.stt_ms ?? null,
            dictate_ms: dictateMs ?? result.telemetry?.dictate_ms ?? null,
            translate_ms: translateMs ?? result.telemetry?.translate_ms ?? null,
          },
          stress_test_tokens: result.stress_test_tokens || [],
          ratings,
          issue_tags: issueTags,
          notes,
        }),
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        format === "json"
          ? "bulbul-v4-pro-beta-report.json"
          : "bulbul-v4-pro-beta-report.md";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  if (!result) {
    return (
      <TempleCard pillars className="p-8 text-center space-y-2.5">
        <FlaskConical className="w-8 h-8 text-[var(--sv-text-accent)] mx-auto" />
        <h2 className="font-display text-xl font-bold text-[var(--sv-text-primary)]">
          Bulbul Beta Tester Lab
        </h2>
        <p className="text-sm text-[var(--sv-text-muted)] max-w-md mx-auto">
          Upload a medical report in the <strong className="text-[var(--sv-text-primary)]">Patient Guide</strong> tab to capture session latencies, replay tricky Indian medical tokens, and export your Bulbul feedback report.
        </p>
      </TempleCard>
    );
  }

  return (
    <div className="space-y-4 pb-2">
      <audio ref={replayAudioRef} className="hidden" />

      {/* 1. Slim Session Latency Strip */}
      <TempleCard>
        <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--sv-text-accent-small)] shrink-0">
            <Activity className="w-4 h-4 text-[var(--sv-text-accent)]" />
            <span>Session Latency</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {latencyItems.map((item) => (
              <div
                key={item.label}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--sv-card-subtle)] border border-[var(--sv-border)] text-xs"
              >
                <span className="font-semibold text-[var(--sv-text-primary)]">{item.label}:</span>
                <span className="font-bold text-[var(--sv-btn-green)]">{item.ms} ms</span>
                {item.model && (
                  <span className="hidden sm:inline text-[10px] text-[var(--sv-text-muted)]">
                    ({item.model})
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </TempleCard>

      {/* 2. Bulbul Stress-Test Token Replay + Custom Test + Male/Female Live Compare */}
      <TempleCard>
        <ToranaArchHeader
          title="Bulbul Stress-Test Token Replay"
          subtitle="Replay auto-extracted medical tokens or test custom edge cases"
          badge={
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCompareGender("male")}
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-all ${
                  compareGender === "male"
                    ? "bg-[var(--sv-btn-green)] text-white"
                    : "text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)]"
                }`}
              >
                👨‍⚕️ Male
              </button>
              <button
                type="button"
                onClick={() => setCompareGender("female")}
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-all ${
                  compareGender === "female"
                    ? "bg-[var(--sv-btn-green)] text-white"
                    : "text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)]"
                }`}
              >
                👩‍⚕️ Female
              </button>
            </div>
          }
        />
        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(result.stress_test_tokens || []).map((tok, idx) => {
              const key = `tok-${idx}`;
              const isBusy = replayingToken === key;
              return (
                <div
                  key={key}
                  className="p-3 rounded-xl bg-[var(--sv-card-subtle)] border border-[var(--sv-border)] flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-[var(--sv-warning-bg)] text-[var(--sv-text-accent-small)]">
                        {tok.token}
                      </span>
                      <span className="text-[11px] uppercase tracking-wider text-[var(--sv-text-muted)]">
                        {tok.category.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--sv-text-primary)] line-clamp-2">
                      {tok.context_sentence}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleReplay(tok.context_sentence, key)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] text-white text-xs font-semibold shrink-0 transition-colors"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>Replay</span>
                  </button>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[var(--sv-divider)] space-y-2">
            <label
              htmlFor="custom-stress"
              className="flex items-center gap-1.5 text-sm font-semibold text-[var(--sv-text-primary)]"
            >
              <Sparkles className="w-4 h-4 text-[var(--sv-text-accent)]" />
              <span>Custom Stress-Test Sentence ({compareGender === "male" ? "Male" : "Female"} Voice)</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="custom-stress"
                type="text"
                value={customPhrase}
                onChange={(e) => setCustomPhrase(e.target.value)}
                className="flex-1 px-4 py-2 rounded-xl bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-sm text-[var(--sv-text-primary)] focus:outline-none focus:border-[var(--sv-btn-green)]"
              />
              <button
                type="button"
                disabled={replayingToken === "custom"}
                onClick={() => handleReplay(customPhrase, "custom")}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] text-white font-semibold text-sm transition-colors"
              >
                {replayingToken === "custom" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span>Synthesize &amp; Play</span>
              </button>
            </div>
            {replayInfo && (
              <p className="text-xs text-[var(--sv-success)] font-medium">
                Last replay: {replayInfo.tts_ms} ms · Model: {replayInfo.model_used} ({replayInfo.gender})
              </p>
            )}
          </div>
        </div>
      </TempleCard>

      {/* 3 & 4. Structured Hands-On Feedback Form + 1-Click Export */}
      <TempleCard>
        <ToranaArchHeader
          title="Structured Hands-On Feedback & Export"
          subtitle="Rate Bulbul voice quality and export your session report for the Sarvam team"
        />
        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { key: "naturalness", label: "Naturalness & Warmth" },
              { key: "emotional_tone", label: "Emotional Tone Shifts" },
              { key: "emphasis_accuracy", label: "Emphasis Accuracy" },
              { key: "indian_pronunciation", label: "Indian Pronunciation" },
            ].map((metric) => (
              <div
                key={metric.key}
                className="p-3 rounded-xl bg-[var(--sv-card-subtle)] border border-[var(--sv-border)] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--sv-text-primary)]">
                  <Sliders className="w-4 h-4 text-[var(--sv-text-accent)]" />
                  <span>{metric.label}</span>
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRatings((prev) => ({ ...prev, [metric.key]: val }))}
                      className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                        ratings[metric.key] === val
                          ? "bg-[var(--sv-btn-green)] text-white shadow-sm"
                          : "bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-[var(--sv-text-muted)] hover:border-[var(--sv-btn-green)]"
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {ISSUE_TAGS.map((tag) => {
              const selected = issueTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                    selected
                      ? "bg-[var(--sv-danger-bg)] border-[var(--sv-progress-red)] text-[var(--sv-progress-red)]"
                      : "bg-[var(--sv-card-subtle)] border-[var(--sv-border)] text-[var(--sv-text-muted)] hover:border-[var(--sv-btn-green)]"
                  }`}
                >
                  {selected && <Check className="w-3 h-3" />}
                  <span>{tag}</span>
                </button>
              );
            })}
          </div>

          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes for the Sarvam AI Bulbul team…"
            className="w-full px-4 py-2 rounded-xl bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-sm text-[var(--sv-text-primary)] placeholder:text-[var(--sv-text-muted)] focus:outline-none focus:border-[var(--sv-btn-green)]"
          />

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              disabled={exporting}
              onClick={() => handleExport("json")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--sv-input-bg)] hover:bg-[var(--sv-card-subtle)] text-[var(--sv-text-primary)] border border-[var(--sv-border-strong)] font-semibold text-sm transition-colors"
            >
              <Download className="w-4 h-4 text-[var(--sv-text-accent-small)]" />
              <span>Export Feedback (.json)</span>
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => handleExport("markdown")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] text-white font-semibold text-sm shadow-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export Feedback (.md)</span>
            </button>
          </div>
        </div>
      </TempleCard>
    </div>
  );
}
