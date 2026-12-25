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
    <div className="bg-[#FFFDF8]/95 border border-[#C49A45]/55 rounded-xl py-2 px-3 sm:px-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        {/* Left: Percentage Badge + Active Step Name on Mobile */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#7A1C1C] text-white shadow-sm">
            Step {currentStep} of 4 · {pct}%
          </span>
          <span className="sm:hidden text-xs font-semibold text-[#7A1C1C]">
            {activeTitle}
          </span>
        </div>

        {/* Center: Animated Sacred-Gold Journey Track */}
        <div className="relative flex-1 max-w-xl mx-2 hidden sm:flex items-center justify-between">
          {/* Background Track */}
          <div className="absolute left-3 right-3 top-1/2 -translate-y-1/2 h-1.5 bg-[#E6D5B8]/60 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#1B6B4A] via-[#C85A17] to-[#B8862D] transition-all duration-700 ease-out rounded-full"
              style={{ width: `${((currentStep - 1) / 3) * 100}%` }}
            />
          </div>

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
                    ? "bg-[#FAF5EB] text-[#5C4938]/40 border-[#C49A45]/25 opacity-50"
                    : isActive
                    ? "bg-gradient-to-r from-[#7A1C1C] to-[#C85A17] text-white border-[#7A1C1C] active-halo scale-105"
                    : isDone
                    ? "bg-[#1B6B4A] text-white border-[#1B6B4A] hover:opacity-95"
                    : "bg-[#FFFDF8] text-[#5C4938] border-[#C49A45]/50"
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

        {/* Mobile Compact Progress Bar */}
        <div className="flex-1 sm:hidden h-2 bg-[#E6D5B8]/70 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#1B6B4A] via-[#C85A17] to-[#B8862D] transition-all duration-700 ease-out rounded-full"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Right: Remaining status */}
        <span className="text-xs font-medium text-[#5C4938] shrink-0 hidden md:inline">
          {pct === 100 ? "Complete" : `${100 - pct}% remaining`}
        </span>
      </div>
    </div>
  );
}
