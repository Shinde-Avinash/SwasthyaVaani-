import React from "react";
import { ArrowLeft, HelpCircle, Printer, RotateCcw, ShieldAlert } from "lucide-react";
import { TempleCard, ToranaArchHeader } from "./TempleMotifs";

export default function SafetyStep({ result, onBack, onRestart }) {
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
          subtitle="Immediate precautions and smart questions to carry to your physician"
          badge="Step 4 · Complete"
        />

        {/* Scrollable Card Body */}
        <div className="flex-1 min-h-0 overflow-y-auto temple-scroll px-4 sm:px-8 py-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left: Critical Safety Warnings */}
            <div className="rounded-2xl bg-[#FDF2F2] border border-[#A62323]/30 p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#8B1E1E] font-display text-xl font-bold">
                <ShieldAlert className="w-5 h-5 shrink-0 text-[#A62323]" />
                <h3>Critical Safety Warnings</h3>
              </div>
              <ul className="space-y-2.5">
                {(result.safety_warnings || []).map((warn, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm sm:text-base text-[#1E1610] leading-relaxed"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#A62323]/15 text-[#8B1E1E] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      !
                    </span>
                    <span>{warn}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right: Smart Questions for the Doctor */}
            <div className="rounded-2xl bg-[#FFFDF8] border border-[#C49A45]/50 p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#7A1C1C] font-display text-xl font-bold">
                <HelpCircle className="w-5 h-5 text-[#C85A17] shrink-0" />
                <h3>Questions for Your Doctor</h3>
              </div>
              <ul className="space-y-2.5">
                {(result.doctor_questions || []).map((q, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm sm:text-base text-[#1E1610] leading-relaxed"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#C85A17]/15 text-[#7A1C1C] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="shrink-0 px-4 sm:px-8 pb-3.5 pt-3 border-t border-[#E4D1B0] bg-[#FFFDF8] relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="h-10 px-4 rounded-full inline-flex items-center justify-center gap-1.5 border border-[#DFC9A3] bg-[#FAF5EB] hover:bg-[#F2E8D5] text-sm font-medium text-[#7A1C1C] hover:-translate-y-0.5 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-10 px-4 rounded-full inline-flex items-center justify-center gap-2 bg-[#FDF6E7] border border-[#C88A2E] text-[#7A1C1C] hover:bg-[#F7E8C8] text-sm font-medium shadow-sm hover:-translate-y-0.5 transition-all"
            >
              <Printer className="w-4 h-4 text-[#C85A17]" />
              <span>Print / Save Visit Card</span>
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="h-10 px-5 rounded-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#7A1C1C] to-[#C85A17] hover:opacity-95 text-white text-sm font-medium shadow-sm hover:-translate-y-0.5 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Upload Another Report</span>
            </button>
          </div>
        </div>
      </TempleCard>

      {/* Dedicated 1-Page Print-Ready Doctor Visit Card */}
      <section className="print-only p-6 text-[#1E1610] max-w-3xl mx-auto space-y-5">
        <div className="border-b-2 border-[#7A1C1C] pb-3 flex items-baseline justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#7A1C1C]">
              SwasthyaVaani · Doctor Visit Summary
            </h1>
            <p className="text-xs text-[#5C4938]">
              Educational Report Companion · {result.language_label}
            </p>
          </div>
          <div className="text-xs font-semibold text-[#5C4938]">Date: {today}</div>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#7A1C1C] mb-1">
            Plain-Language Overview
          </h2>
          <p className="text-sm leading-relaxed">{result.summary}</p>
        </div>

        {displayLabs.length > 0 && (
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#7A1C1C] mb-1.5">
              {flaggedLabs.length > 0 ? "Key / Flagged Lab Values" : "Key Lab Values"}
            </h2>
            <table className="w-full text-xs border-collapse border border-[#C49A45]">
              <thead>
                <tr className="bg-[#FAF5EB]">
                  <th className="border border-[#C49A45] px-2.5 py-1.5 text-left">Parameter</th>
                  <th className="border border-[#C49A45] px-2.5 py-1.5 text-left">Result</th>
                  <th className="border border-[#C49A45] px-2.5 py-1.5 text-left">Reference</th>
                  <th className="border border-[#C49A45] px-2.5 py-1.5 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {displayLabs.map((p, i) => (
                  <tr key={i}>
                    <td className="border border-[#C49A45] px-2.5 py-1.5 font-semibold">{p.name}</td>
                    <td className="border border-[#C49A45] px-2.5 py-1.5">
                      {p.value} {p.unit}
                    </td>
                    <td className="border border-[#C49A45] px-2.5 py-1.5">{p.reference_range || "—"}</td>
                    <td className="border border-[#C49A45] px-2.5 py-1.5 uppercase font-semibold">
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
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#7A1C1C] mb-1.5">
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

        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#8B1E1E] mb-1.5">
            Critical Safety Warnings
          </h2>
          <ul className="text-xs space-y-1 list-disc pl-5">
            {(result.safety_warnings || []).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#7A1C1C] mb-1.5">
            Questions Checklist for Your Doctor
          </h2>
          <ul className="text-xs space-y-2">
            {(result.doctor_questions || []).map((q, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="inline-block w-3.5 h-3.5 border border-[#1E1610] shrink-0 mt-0.5" />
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
