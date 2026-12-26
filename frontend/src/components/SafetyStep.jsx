import React, { useCallback, useState } from "react";
import {
  ArrowLeft,
  Copy,
  ExternalLink,
  HelpCircle,
  Loader2,
  Mic,
  PhoneCall,
  Printer,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
} from "lucide-react";
import { TempleCard, ToranaArchHeader } from "./TempleMotifs";
import { getSarvamHeaders, getSavedVoiceAgentId } from "../utils/apiKey";
import { useVoiceRecorder } from "../utils/useVoiceRecorder";

export default function SafetyStep({
  result,
  language,
  onToast,
  onDictateLatency,
  onVoiceAgentStatus,
  onCoworkExported,
  onOpenSettings,
  onBack,
  onRestart,
}) {
  // Dictate Doctor Visit Notes
  const [visitNotes, setVisitNotes] = useState("");
  const [dictateDiff, setDictateDiff] = useState(null);
  const [showDiff, setShowDiff] = useState(false);

  // Follow-Up Call (Voice Agent)
  const [phone, setPhone] = useState("+91");
  const [reminderTime, setReminderTime] = useState("08:00 AM");
  const [callingAgent, setCallingAgent] = useState(false);
  const [agentOutcome, setAgentOutcome] = useState(null);

  const getDictateExtras = useCallback(
    () => ({
      language_code: language,
      mode: "codemix",
      vocabulary_terms: JSON.stringify(result?.vocabulary_terms || []),
    }),
    [language, result?.vocabulary_terms]
  );

  const { isRecording, isTranscribing, toggleRecording } = useVoiceRecorder({
    endpoint: "/api/dictate",
    getExtraFormData: getDictateExtras,
    onDictateResult: (data) => {
      onDictateLatency?.(data.dictate_ms);
      setVisitNotes((prev) =>
        prev ? `${prev}\n• ${data.finished_text}` : `• ${data.finished_text}`
      );
      setDictateDiff({
        raw: data.raw_transcript,
        finished: data.finished_text,
        corrections: data.corrections || [],
      });
      onToast?.({ type: "success", message: "Doctor visit note cleaned with Sarvam Dictate!" });
    },
    onError: (msg) => onToast?.({ type: "error", message: msg }),
  });

  const handleTriggerCall = async (e) => {
    e.preventDefault();
    if (!phone.trim() || phone.trim().length < 8) {
      onToast?.({ type: "error", message: "Enter a valid phone number (e.g., +9198XXXXXXXX)." });
      return;
    }
    setCallingAgent(true);
    try {
      const res = await fetch("/api/voice-agent/call", {
        method: "POST",
        headers: getSarvamHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          phone_number: phone.trim(),
          language,
          reminder_time: reminderTime,
          report_summary: result.summary,
          agent_id_override: getSavedVoiceAgentId() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Voice Agent call failed.");
      setAgentOutcome(data);
      onVoiceAgentStatus?.(
        data.status === "dispatched" ? "live" : "needs_id",
        data.status === "dispatched" ? `Call ${data.call_id || "scheduled"}` : "Needs Agent ID"
      );
      onToast?.({
        type: data.status === "dispatched" ? "success" : "error",
        message: data.message,
      });
    } catch (err) {
      onToast?.({ type: "error", message: err.message });
    } finally {
      setCallingAgent(false);
    }
  };

  const handleCopyAgentScript = () => {
    const script =
      agentOutcome?.agent_blueprint ||
      `Persona: Warm Indian family caregiver calling on behalf of SwasthyaVaani.\nLanguage: ${result.language_label}\nReminder Time: ${reminderTime}\nSummary: ${result.summary}\nSafety Rules: ${(result.safety_warnings || []).join("; ")}`;
    navigator.clipboard?.writeText(script).catch(() => {});
    onToast?.({ type: "success", message: "Voice Agent script copied to clipboard!" });
  };

  const handleSendToCowork = () => {
    const packMd = `# SwasthyaVaani Caregiver Brief (Indus Cowork Pack)\n\n**Language:** ${result.language_label}\n\n## Report Summary\n${result.summary}\n\n## Safety Warnings\n${(result.safety_warnings || []).map((w) => `- ${w}`).join("\n")}\n\n## Doctor Questions\n${(result.doctor_questions || []).map((q, i) => `${i + 1}. ${q}`).join("\n")}\n\n## Reusable Cowork Agent Prompt\nCreate a daily morning & night medicine briefing and doctor-appointment prep checklist based on the knowledge above.`;
    const packJson = JSON.stringify(
      {
        source: "SwasthyaVaani",
        language: result.language_label,
        summary: result.summary,
        safety_warnings: result.safety_warnings || [],
        doctor_questions: result.doctor_questions || [],
        lab_parameters: result.lab_parameters || [],
        medicines: result.medicines || [],
        cowork_prompt:
          "Create a daily morning & night medicine briefing and doctor-appointment prep checklist based on this report.",
      },
      null,
      2
    );
    navigator.clipboard?.writeText(packMd).catch(() => {});

    const triggerDownload = (content, mime, filename) => {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    };

    triggerDownload(packMd, "text/markdown;charset=utf-8", "SwasthyaVaani_Indus_Cowork_Pack.md");
    triggerDownload(packJson, "application/json;charset=utf-8", "SwasthyaVaani_Indus_Cowork_Pack.json");
    onCoworkExported?.();
    onToast?.({
      type: "success",
      message: "Cowork Pack (.md + .json) downloaded & copied! Paste into indus.sarvam.ai/indus.",
    });
  };

  const today = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const flaggedLabs = (result.lab_parameters || []).filter(
    (p) => p.status !== "normal"
  );
  const displayLabs =
    flaggedLabs.length > 0 ? flaggedLabs : (result.lab_parameters || []).slice(0, 6);

  return (
    <>
      <TempleCard
        pillars
        className="no-print lg:h-full lg:max-h-[calc(100vh-156px)] flex flex-col overflow-hidden step-enter"
      >
        <ToranaArchHeader
          title="Safety & Next Doctor Visit"
          subtitle="Precautions, doctor questions, visit dictation, follow-up call & Cowork"
          badge="Step 4 · Complete"
        />

        {/* Scrollable Card Body */}
        <div className="flex-1 min-h-0 overflow-y-auto temple-scroll px-4 sm:px-8 py-4 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left: Critical Safety Warnings */}
            <div className="rounded-2xl bg-[var(--sv-danger-bg)] border border-[var(--sv-danger-border)] p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-[var(--sv-danger)] font-display text-lg font-bold">
                <ShieldAlert className="w-5 h-5 shrink-0 text-[var(--sv-danger)]" />
                <h3>Critical Safety Warnings</h3>
              </div>
              <ul className="space-y-2">
                {(result.safety_warnings || []).map((warn, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--sv-text-primary)] leading-relaxed"
                  >
                    <span className="w-4 h-4 rounded-full bg-[var(--sv-danger)]/15 text-[var(--sv-danger)] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      !
                    </span>
                    <span>{warn}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right: Smart Questions for the Doctor */}
            <div className="rounded-2xl bg-[var(--sv-input-bg)] border border-[var(--sv-border)] p-4 sm:p-5 space-y-2.5 shadow-[var(--sv-shadow-soft)]">
              <div className="flex items-center gap-2 text-[var(--sv-text-primary)] font-display text-lg font-bold">
                <HelpCircle className="w-5 h-5 text-[var(--sv-text-accent)] shrink-0" />
                <h3>Questions for Your Doctor</h3>
              </div>
              <ul className="space-y-2">
                {(result.doctor_questions || []).map((q, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--sv-text-primary)] leading-relaxed"
                  >
                    <span className="w-4 h-4 rounded-full bg-[var(--sv-warning-bg)] text-[var(--sv-text-accent-small)] border border-[var(--sv-text-accent)]/40 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Row 2: Dictate Doctor Visit Notes + Follow-Up Call (Voice Agent) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Dictate Doctor Visit Notes */}
            <div className="rounded-2xl bg-[var(--sv-card-subtle)] border border-[var(--sv-border)] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--sv-text-accent)]" />
                  <h3 className="text-sm font-bold text-[var(--sv-text-primary)]">
                    Dictate Doctor Visit Notes (Sarvam Dictate)
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={toggleRecording}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    isRecording
                      ? "bg-[#DC2626] text-white animate-pulse"
                      : "bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] text-white"
                  }`}
                >
                  {isTranscribing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isRecording ? (
                    <Square className="w-3.5 h-3.5" />
                  ) : (
                    <Mic className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isTranscribing ? "Cleaning…" : isRecording ? "Stop" : "Speak Notes"}
                  </span>
                </button>
              </div>

              <textarea
                rows={2}
                value={visitNotes}
                onChange={(e) => setVisitNotes(e.target.value)}
                placeholder="Tap Speak Notes after your clinic visit (e.g., 'take Telma 40 after breakfast, review in 1 month')…"
                className="w-full px-3 py-2 rounded-xl bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-xs sm:text-sm text-[var(--sv-text-primary)] placeholder:text-[var(--sv-text-muted)] focus:outline-none focus:border-[var(--sv-btn-green)]"
              />

              {dictateDiff && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowDiff((s) => !s)}
                    className="text-[11px] font-semibold text-[var(--sv-text-accent-small)] hover:underline"
                  >
                    {showDiff ? "Hide What Dictate Fixed" : "Show What Dictate Fixed"}
                  </button>
                  {showDiff && (
                    <div className="mt-1.5 p-2 rounded-lg bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-[11px] space-y-1 text-[var(--sv-text-primary)]">
                      <div>
                        <strong className="text-[var(--sv-text-muted)]">Raw:</strong> {dictateDiff.raw}
                      </div>
                      <div>
                        <strong className="text-[var(--sv-btn-green)]">Cleaned:</strong> {dictateDiff.finished}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Follow-Up Call (Voice Agent Samvaad) + Indus Cowork */}
            <div className="rounded-2xl bg-[var(--sv-card-subtle)] border border-[var(--sv-border)] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PhoneCall className="w-4 h-4 text-[var(--sv-btn-green)]" />
                  <h3 className="text-sm font-bold text-[var(--sv-text-primary)]">
                    Follow-Up Call (Voice Agent · Samvaad)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleCopyAgentScript}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sv-text-accent-small)] hover:underline"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy Agent Script</span>
                </button>
              </div>

              <form onSubmit={handleTriggerCall} className="flex flex-wrap items-center gap-2">
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+9198XXXXXXXX"
                  className="flex-1 min-w-[130px] px-3 py-1.5 rounded-lg bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-xs text-[var(--sv-text-primary)] focus:outline-none focus:border-[var(--sv-btn-green)]"
                />
                <input
                  type="text"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="w-24 px-2.5 py-1.5 rounded-lg bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-xs text-[var(--sv-text-primary)] focus:outline-none focus:border-[var(--sv-btn-green)]"
                />
                <button
                  type="submit"
                  disabled={callingAgent}
                  className="px-3.5 py-1.5 rounded-full bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  {callingAgent && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>Schedule Call</span>
                </button>
              </form>

              {agentOutcome?.status === "needs_id" && (
                <div className="text-[11px] text-[var(--sv-warning)] bg-[var(--sv-warning-bg)] border border-[var(--sv-warning-border)] rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2">
                  <span>Add Voice Agent ID in Settings for live PSTN calls. Script is ready above.</span>
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="font-bold underline shrink-0"
                    >
                      Open ⚙️ Settings
                    </button>
                  )}
                </div>
              )}

              {/* Indus Cowork Export */}
              <div className="pt-1.5 border-t border-[var(--sv-border)] space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleSendToCowork}
                    className="px-3 py-1 rounded-full bg-[var(--sv-input-bg)] border border-[var(--sv-border-strong)] hover:bg-[var(--sv-btn-green-soft)] hover:border-[var(--sv-btn-green)] text-xs font-semibold text-[var(--sv-text-primary)] transition-colors"
                  >
                    Send Caregiver Pack to Cowork
                  </button>
                  <a
                    href="https://indus.sarvam.ai/indus"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sv-text-accent-small)] hover:underline"
                  >
                    Open Indus Cowork <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="text-[10px] text-[var(--sv-text-muted)] leading-snug">
                  1. Click <strong>Send Caregiver Pack</strong> to download <code>.md</code> + <code>.json</code> &amp; copy the prompt. 2. Open Indus Cowork and paste/upload into a new workspace.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="shrink-0 px-4 sm:px-8 pb-3.5 pt-3 border-t border-[var(--sv-divider)] bg-[var(--sv-card-bg)] relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="h-10 px-4 rounded-full inline-flex items-center justify-center gap-1.5 border border-[var(--sv-border-strong)] bg-[var(--sv-input-bg)] hover:bg-[var(--sv-card-subtle)] text-sm font-medium text-[var(--sv-text-primary)] hover:-translate-y-0.5 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-10 px-4 rounded-full inline-flex items-center justify-center gap-2 bg-[var(--sv-input-bg)] border border-[var(--sv-border-strong)] text-[var(--sv-text-primary)] hover:bg-[var(--sv-card-subtle)] text-sm font-medium shadow-sm hover:-translate-y-0.5 transition-all"
            >
              <Printer className="w-4 h-4 text-[var(--sv-text-accent-small)]" />
              <span>Print / Save Visit Card</span>
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="h-10 px-5 rounded-full inline-flex items-center justify-center gap-2 bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] active:bg-[var(--sv-btn-green-active)] text-white text-sm font-medium shadow-sm hover:-translate-y-0.5 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Upload Another Report</span>
            </button>
          </div>
        </div>
      </TempleCard>

      {/* Dedicated 1-Page Print-Ready Doctor Visit Card */}
      <section className="print-only p-6 text-[#142B34] bg-[#FFFFFF] max-w-3xl mx-auto space-y-5">
        <div className="border-b-2 border-[#18343E] pb-3 flex items-baseline justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#142B34]">
              SwasthyaVaani · Doctor Visit Summary
            </h1>
            <p className="text-xs text-[#48626D]">
              Educational Report Companion · {result.language_label}
            </p>
          </div>
          <div className="text-xs font-semibold text-[#48626D]">Date: {today}</div>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#245B6E] mb-1">
            Plain-Language Overview
          </h2>
          <p className="text-sm leading-relaxed">{result.summary}</p>
        </div>

        {displayLabs.length > 0 && (
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#245B6E] mb-1.5">
              {flaggedLabs.length > 0 ? "Key / Flagged Lab Values" : "Key Lab Values"}
            </h2>
            <table className="w-full text-xs border-collapse border border-[#B6CFDA]">
              <thead>
                <tr className="bg-[#F1F7FA]">
                  <th className="border border-[#B6CFDA] px-2.5 py-1.5 text-left">Parameter</th>
                  <th className="border border-[#B6CFDA] px-2.5 py-1.5 text-left">Result</th>
                  <th className="border border-[#B6CFDA] px-2.5 py-1.5 text-left">Reference</th>
                  <th className="border border-[#B6CFDA] px-2.5 py-1.5 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {displayLabs.map((p, i) => (
                  <tr key={i}>
                    <td className="border border-[#B6CFDA] px-2.5 py-1.5 font-semibold">{p.name}</td>
                    <td className="border border-[#B6CFDA] px-2.5 py-1.5">
                      {p.value} {p.unit}
                    </td>
                    <td className="border border-[#B6CFDA] px-2.5 py-1.5">{p.reference_range || "—"}</td>
                    <td className="border border-[#B6CFDA] px-2.5 py-1.5 uppercase font-semibold">
                      {p.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {(result.medicines || []).length > 0 && (
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#245B6E] mb-1.5">
              Medicine Schedule
            </h2>
            <ul className="text-xs space-y-1">
              {result.medicines.map((m, i) => (
                <li key={i}>
                  <strong>{m.name}</strong> ({m.dosage}) · {m.timing_code} ·{" "}
                  {m.food_instruction.replace("_", " ")}
                </li>
              ))}
            </ul>
          </div>
        )}

        {visitNotes && (
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#245B6E] mb-1.5">
              Dictated Visit Notes
            </h2>
            <p className="text-xs whitespace-pre-line">{visitNotes}</p>
          </div>
        )}

        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#A62626] mb-1.5">
            Critical Safety Warnings
          </h2>
          <ul className="text-xs space-y-1 list-disc pl-5">
            {(result.safety_warnings || []).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#245B6E] mb-1.5">
            Questions Checklist for Your Doctor
          </h2>
          <ul className="text-xs space-y-2">
            {(result.doctor_questions || []).map((q, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="inline-block w-3.5 h-3.5 border border-[#142B34] shrink-0 mt-0.5" />
                <span>
                  {i + 1}. {q}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
