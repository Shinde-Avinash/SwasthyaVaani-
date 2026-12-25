import React from "react";
import { Check } from "lucide-react";

const STEP_META = [
  { step: 1, label: "Upload" },
  { step: 2, label: "Voice Guide" },
  { step: 3, label: "Parameters" },
  { step: 4, label: "Safety" },
];

export default function WizardProgressBar({
  currentStep,
  reportType,
  isMedicalDocument = true,
  onStepClick,
}) {
  const pct = currentStep * 25;
  const steps = STEP_META.map((s) =>
    s.step === 3 && reportType === "prescription"
      ? { ...s, label: "Medicines" }
      : s
  );
  const activeTitle = steps[currentStep - 1]?.label || "";

  return (
    <div className="bg-[rgba(255,255,255,0.92)] border border-[#D6E6EC] rounded-xl py-2 px-3 sm:px-4 shadow-[0_4px_14px_rgba(20,43,52,0.06)]">
      <div className="flex items-center justify-between gap-3">
        {/* Left: Percentage Badge with Red % */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FFFFFF] border border-[#DC2626] text-[#36281F] shadow-sm">
            <span>Step {currentStep} of 4 ·</span>
            <span className="text-[#DC2626] font-extrabold">{pct}%</span>
          </span>
          <span className="sm:hidden text-xs font-semibold text-[#36281F]">
            {activeTitle}
          </span>
        </div>

        {/* Center: Red + Green Nodes with Blue Middle Connecting Line */}
        <div className="relative flex-1 max-w-xl mx-2 hidden sm:flex items-center justify-between">
          {/* Strict Blue (#2563EB) Middle Horizontal Line */}
          <div className="absolute left-3 right-3 top-1/2 -translate-y-1/2 h-[3px] bg-[#2563EB] rounded-full" />

          {steps.map((item) => {
            const isDone = currentStep > item.step;
            const isActive = currentStep === item.step;
            const isDisabledByGuardrail = !isMedicalDocument && item.step >= 3;
            const canJump =
              !isDisabledByGuardrail && item.step <= currentStep && onStepClick;
            return (
              <button
                key={item.step}
                type="button"
                disabled={!canJump}
                onClick={() => canJump && onStepClick(item.step)}
                className={`relative z-10 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-all duration-300 disabled:cursor-default ${
                  isDisabledByGuardrail
                    ? "bg-[#FFFFFF] text-[#DC2626] border-[#DC2626] opacity-55"
                    : isActive
                    ? "bg-[#089E26] text-white border-[#089E26] active-halo scale-105"
                    : isDone
                    ? "bg-[#089E26] text-white border-[#089E26] hover:bg-[#067D1E]"
                    : "bg-[#FFFFFF] text-[#DC2626] border-[#DC2626]"
                }`}
              >
                <span className="font-bold flex items-center justify-center">
                  {isDone ? (
                    <Check className="w-3.5 h-3.5 check-pop" />
                  ) : (
                    item.step
                  )}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Mobile Compact Dual-Tone Progress Bar (Green completed / Red remaining) */}
        <div className="flex-1 sm:hidden h-2 bg-[#DC2626]/20 border border-[#DC2626]/40 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#089E26] transition-all duration-700 ease-out rounded-full"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Right: Remaining % in Red */}
        <span className="text-xs font-bold shrink-0 hidden md:inline">
          {pct === 100 ? (
            <span className="text-[#089E26]">Complete</span>
          ) : (
            <span className="text-[#DC2626]">{100 - pct}% remaining</span>
          )}
        </span>
      </div>
    </div>
  );
}
