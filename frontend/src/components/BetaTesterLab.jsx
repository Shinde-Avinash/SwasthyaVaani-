import React, { useRef, useState } from "react";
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
  "Dosage (1-0-1) mispronounced",
  "Brand name accent",
  "Unit (mg/dL) phrasing",
  "Code-mix transition",
  "Need stronger emphasis",
  "Pace too fast/slow",
];

export default function BetaTesterLab({
  result,
  language,
  voicePreset,
  sttMs,
}) {
  const replayAudioRef = useRef(null);
  const [replayingToken, setReplayingToken] = useState(null);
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
        }),
      });
      if (!res.ok) throw new Error("TTS replay failed");
      const data = await res.json();
      setReplayInfo({
        tokenKey,
        tts_ms: data.tts_ms,
        model_used: data.model_used,
        mode: data.mode,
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
      <TempleCard pillars className="p-10 text-center space-y-3">
        <FlaskConical className="w-10 h-10 text-[#EE8828] mx-auto" />
        <h2 className="font-display text-2xl font-bold text-[#36281F]">
          Bulbul v4 Pro Beta Tester Lab
        </h2>
        <p className="text-base text-[#6A584C] max-w-xl mx-auto">
          Upload a medical report in the <strong className="text-[#36281F]">Patient Guide</strong> tab first to inspect live Sarvam pipeline latencies, Indian medical pronunciation stress-tests, and export a Beta Feedback Report.
        </p>
      </TempleCard>
    );
  }

  const { telemetry } = result;

  return (
    <div className="space-y-6">
      <audio ref={replayAudioRef} className="hidden" />

      {/* Powered by 4 Sarvam APIs Live Depth Strip */}
      <div className="rounded-xl bg-[#FFFFFF] border border-[#D6E6EC] px-4 py-2.5 shadow-[0_4px_14px_rgba(20,43,52,0.05)] flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-bold uppercase tracking-wider text-[#D67215]">
          Sarvam 4-API Stack
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { name: "Sarvam Document AI", role: "OCR", ms: telemetry.doc_ai_ms },
            { name: "Sarvam 105B", role: "LLM & Q&A", ms: telemetry.llm_ms },
            { name: "Bulbul v4 Pro", role: "TTS", ms: telemetry.tts_ms },
            { name: "Sarvam Saaras v4", role: "STT", ms: sttMs },
          ].map((api) => (
            <div
              key={api.name}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F1F7FA] border border-[#D6E6EC] text-xs"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  api.ms !== null && api.ms !== undefined
                    ? "bg-[#089E26]"
                    : "bg-[#EE8828]"
                }`}
              />
              <span className="font-semibold text-[#36281F]">{api.name}</span>
              <span className="text-[#6A584C]">
                ({api.ms !== null && api.ms !== undefined ? `${api.ms} ms` : api.role})
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 1. Pipeline Latency Breakdown */}
      <TempleCard pillars>
        <ToranaArchHeader
          title="Sarvam Pipeline Latency & Telemetry"
          subtitle="Live execution timings across Document AI, Sarvam 105B, and Bulbul v4 Pro"
          badge={`Mode: ${telemetry.mode}`}
        />
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Document AI",
                ms: telemetry.doc_ai_ms,
                model: telemetry.model_versions?.document_ai,
              },
              {
                label: "Sarvam 105B",
                ms: telemetry.llm_ms,
                model: telemetry.model_versions?.llm,
              },
              {
                label: "Bulbul v4 Pro TTS",
                ms: telemetry.tts_ms,
                model: telemetry.model_versions?.tts,
              },
              {
                label: "Total End-to-End",
                ms: telemetry.total_ms,
                model: `${telemetry.char_count} chars synthesized`,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="p-4 rounded-xl bg-[#F1F7FA] border border-[#D6E6EC]"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D67215]">
                  <Activity className="w-3.5 h-3.5 text-[#EE8828]" />
                  <span>{item.label}</span>
                </div>
                <div className="text-2xl font-bold text-[#36281F] mt-1">
                  {item.ms} <span className="text-sm font-normal text-[#6A584C]">ms</span>
                </div>
                <div className="text-xs text-[#6A584C] mt-1 truncate" title={item.model}>
                  {item.model || "N/A"}
                </div>
              </div>
            ))}
          </div>

          {telemetry.notes && (
            <div className="text-sm bg-[#FDF6E9] border border-[#EDD3A1] text-[#36281F] rounded-xl px-4 py-2.5">
              <strong>Diagnostic Note:</strong> {telemetry.notes}
            </div>
          )}
        </div>
      </TempleCard>

      {/* 2. Indian Medical Stress-Test Checklist */}
      <TempleCard>
        <ToranaArchHeader
          title="Indian Medical Pronunciation Stress-Test"
          subtitle="Click Replay to test Bulbul v4 Pro on brand names, 1-0-1 dosages, units, and code-mixing"
        />
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(result.stress_test_tokens || []).map((tok, idx) => {
              const key = `tok-${idx}`;
              const isBusy = replayingToken === key;
              return (
                <div
                  key={key}
                  className="p-4 rounded-xl bg-[#F1F7FA] border border-[#D6E6EC] flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm px-2 py-0.5 rounded bg-[#FFF4EA] text-[#D67215]">
                        {tok.token}
                      </span>
                      <span className="text-xs uppercase tracking-wider text-[#6A584C]">
                        {tok.category.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-sm text-[#36281F] line-clamp-2">
                      {tok.context_sentence}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleReplay(tok.context_sentence, key)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#089E26] hover:bg-[#067D1E] text-white text-xs font-semibold shrink-0 transition-colors"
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

          {/* Custom Stress-Test Input */}
          <div className="pt-2 border-t border-[#CADCE3] space-y-2">
            <label
              htmlFor="custom-stress"
              className="flex items-center gap-1.5 text-sm font-semibold text-[#36281F]"
            >
              <Sparkles className="w-4 h-4 text-[#EE8828]" />
              <span>Custom Bulbul v4 Pro Stress-Test Sentence</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="custom-stress"
                type="text"
                value={customPhrase}
                onChange={(e) => setCustomPhrase(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#F8FCFD] border border-[#D6E6EC] text-base text-[#36281F] focus:outline-none focus:border-[#089E26]"
              />
              <button
                type="button"
                disabled={replayingToken === "custom"}
                onClick={() => handleReplay(customPhrase, "custom")}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#089E26] hover:bg-[#067D1E] text-white font-semibold text-sm transition-colors"
              >
                {replayingToken === "custom" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span>Synthesize & Play</span>
              </button>
            </div>
            {replayInfo && (
              <p className="text-xs text-[#166B54] font-medium">
                Last replay: {replayInfo.tts_ms} ms · Model: {replayInfo.model_used} ({replayInfo.mode})
              </p>
            )}
          </div>
        </div>
      </TempleCard>

      {/* 3. Hands-On Feedback Form & Export */}
      <TempleCard>
        <ToranaArchHeader
          title="Bulbul v4 Pro Beta Feedback & Export"
          subtitle="Rate voice quality and export a structured report for the Sarvam AI team"
        />
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              { key: "naturalness", label: "Naturalness & Warmth" },
              { key: "emotional_tone", label: "Emotional Tone Shifts" },
              { key: "emphasis_accuracy", label: "Safety Emphasis Accuracy" },
              { key: "indian_pronunciation", label: "Indian Medical Pronunciation" },
            ].map((metric) => (
              <div
                key={metric.key}
                className="p-4 rounded-xl bg-[#F1F7FA] border border-[#D6E6EC] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#36281F]">
                  <Sliders className="w-4 h-4 text-[#EE8828]" />
                  <span>{metric.label}</span>
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setRatings((prev) => ({ ...prev, [metric.key]: val }))
                      }
                      className={`w-8 h-8 rounded-lg text-sm font-bold transition-all ${
                        ratings[metric.key] === val
                          ? "bg-[#089E26] text-white shadow-sm"
                          : "bg-[#FFFFFF] border border-[#D6E6EC] text-[#6A584C] hover:border-[#089E26]"
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Issue Tags */}
          <div>
            <div className="text-sm font-semibold text-[#36281F] mb-2">
              Flag Observed Issues (Optional)
            </div>
            <div className="flex flex-wrap gap-2">
              {ISSUE_TAGS.map((tag) => {
                const selected = issueTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-all ${
                      selected
                        ? "bg-[#FDF2F2] border-[#DC2626] text-[#DC2626]"
                        : "bg-[#F1F7FA] border-[#D6E6EC] text-[#6A584C] hover:border-[#089E26]"
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="beta-notes"
              className="block text-sm font-semibold text-[#36281F] mb-1.5"
            >
              Additional Observations for Sarvam Team
            </label>
            <textarea
              id="beta-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Bulbul v4 Pro handled 'Glycomet-GP 1' clearly in Hindi, and slowed down nicely for the safety warning."
              className="w-full px-4 py-3 rounded-xl bg-[#F8FCFD] border border-[#D6E6EC] text-base text-[#36281F] focus:outline-none focus:border-[#089E26]"
            />
          </div>

          {/* Export Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => handleExport("json")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-[#F1F7FA] text-[#36281F] border border-[#C9D8DE] font-semibold text-sm transition-colors"
            >
              <Download className="w-4 h-4 text-[#D67215]" />
              <span>Export JSON Report</span>
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => handleExport("markdown")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#089E26] hover:bg-[#067D1E] text-white font-semibold text-sm shadow-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export Markdown Report (.md)</span>
            </button>
          </div>
        </div>
      </TempleCard>
    </div>
  );
}
