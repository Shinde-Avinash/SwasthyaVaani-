import React from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Moon,
  Pill,
  ShieldAlert,
  Sun,
  Sunrise,
  Utensils,
} from "lucide-react";
import { TempleCard, ToranaArchHeader } from "./TempleMotifs";

const STATUS_STYLES = {
  normal: {
    label: "Normal",
    cls: "bg-[#ECF7F3] text-[#166B54] border-[#B5E0D3]",
    icon: CheckCircle2,
  },
  attention: {
    label: "Borderline",
    cls: "bg-[#FDF6E9] text-[#A66310] border-[#EDD3A1]",
    icon: AlertCircle,
  },
  urgent: {
    label: "Consult Doctor",
    cls: "bg-[#FDF2F2] text-[#A62626] border-[#F0C2C2]",
    icon: ShieldAlert,
  },
};

const FOOD_LABELS = {
  before_food: "Before Food",
  after_food: "After Food",
  with_food: "With Food",
  anytime: "Anytime",
};

export default function ParametersStep({ result, onBack, onNext }) {
  const isRx =
    result.report_type === "prescription" ||
    (result.medicines?.length > 0 && (!result.lab_parameters || result.lab_parameters.length === 0));

  return (
    <TempleCard
      pillars
      className="lg:h-full lg:max-h-[calc(100vh-156px)] flex flex-col overflow-hidden step-enter"
    >
      <ToranaArchHeader
        title={isRx ? "Medicine Schedule (Dinacharya)" : "Lab Parameters Breakdown"}
        subtitle={
          isRx
            ? "Compact daily timing & food instructions"
            : "Key values compared with healthy reference ranges"
        }
        badge={`Step 3 · ${result.language_label}`}
      />

      {/* Scrollable Card Body */}
      <div className="flex-1 min-h-0 overflow-y-auto temple-scroll px-4 sm:px-8 py-4">
        {isRx ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {(result.medicines || []).map((med, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-[#FFFFFF] border border-[#D6E6EC] flex flex-col justify-between gap-2.5 shadow-[0_4px_14px_rgba(20,43,52,0.05)] hover:-translate-y-0.5 transition-transform"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Pill className="w-4 h-4 text-[#EE8828] shrink-0" />
                      <h3 className="font-display text-lg font-bold text-[#36281F] truncate">
                        {med.name}
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#FFF4EA] text-[#D67215] border border-[#EE8828]/40 shrink-0">
                      {med.timing_code}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#6A584C] mt-1">
                    <span>{med.dosage}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#166B54]">
                      <Utensils className="w-3 h-3" />
                      {FOOD_LABELS[med.food_instruction] || "After Food"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-[11px] font-semibold">
                  {[
                    { label: "Morn", active: med.morning, Icon: Sunrise },
                    { label: "Aft", active: med.afternoon, Icon: Sun },
                    { label: "Night", active: med.night, Icon: Moon },
                  ].map((slot) => (
                    <div
                      key={slot.label}
                      className={`flex items-center justify-center gap-1 py-1 rounded border ${
                        slot.active
                          ? "bg-[#ECF7F3] border-[#B5E0D3] text-[#166B54]"
                          : "bg-[#F1F7FA] border-[#D6E6EC] text-[#6A584C]"
                      }`}
                    >
                      <slot.Icon className="w-3 h-3" />
                      <span>{slot.label}</span>
                    </div>
                  ))}
                </div>

                <p className="text-xs sm:text-sm text-[#36281F] leading-snug line-clamp-2">
                  {med.purpose}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {(result.lab_parameters || []).map((param, idx) => {
              const st = STATUS_STYLES[param.status] || STATUS_STYLES.normal;
              const Icon = st.icon;
              return (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#FFFFFF] border border-[#D6E6EC] flex flex-col justify-between gap-2.5 shadow-[0_4px_14px_rgba(20,43,52,0.05)] hover:-translate-y-0.5 transition-transform"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-[#36281F] leading-tight">
                        {param.name}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${st.cls}`}
                      >
                        <Icon className="w-3 h-3" />
                        {st.label}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-2 mt-2">
                      <div>
                        <span className="text-xl font-bold text-[#36281F]">{param.value}</span>{" "}
                        <span className="text-xs font-medium text-[#6A584C]">{param.unit}</span>
                      </div>
                      {param.reference_range && (
                        <span className="text-[11px] text-[#6A584C] bg-[#F1F7FA] px-2 py-0.5 rounded border border-[#D6E6EC] truncate max-w-[140px]">
                          Ref: {param.reference_range}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#36281F] leading-snug border-t border-[#CADCE3] pt-2">
                    {param.plain_meaning}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Action Bar */}
      <div className="shrink-0 px-4 sm:px-8 pb-3.5 pt-3 border-t border-[#CADCE3] bg-[#FFFFFF] relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="h-10 px-4 rounded-full inline-flex items-center justify-center gap-1.5 border border-[#C9D8DE] bg-[#FFFFFF] hover:bg-[#F1F7FA] text-sm font-medium text-[#36281F] hover:-translate-y-0.5 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Voice Guide</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="h-10 px-5 rounded-full inline-flex items-center justify-center gap-2 bg-[#089E26] hover:bg-[#067D1E] active:bg-[#056A19] text-white text-sm font-medium shadow-sm hover:-translate-y-0.5 transition-all"
        >
          <span>Safety & Next Doctor Visit</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </TempleCard>
  );
}
