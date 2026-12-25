import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Moon,
  Pill,
  ShieldAlert,
  Sun,
  Sunrise,
  Utensils,
} from "lucide-react";
import { ShikharaDivider, TempleCard, ToranaArchHeader } from "./TempleMotifs";

const STATUS_STYLES = {
  normal: {
    label: "Normal / Safe",
    cls: "bg-tulsi/10 text-tulsi border-tulsi/35",
    icon: CheckCircle2,
  },
  attention: {
    label: "Needs Attention",
    cls: "bg-haldi/10 text-haldi border-haldi/40",
    icon: AlertCircle,
  },
  urgent: {
    label: "Consult Doctor Soon",
    cls: "bg-sindoor/10 text-sindoor border-sindoor/40",
    icon: ShieldAlert,
  },
};

const FOOD_BADGES = {
  before_food: { label: "Before Food (खाली पेट / खाने से पहले)", cls: "bg-saffron/12 text-kumkum border-saffron/40" },
  after_food: { label: "After Food (खाने के बाद)", cls: "bg-tulsi/10 text-tulsi border-tulsi/35" },
  with_food: { label: "With Food", cls: "bg-brass/15 text-ink border-brass/40" },
  anytime: { label: "Anytime", cls: "bg-sandstone-warm text-ink border-brass/35" },
};

export default function BreakdownCards({ result }) {
  const hasLabs = result.lab_parameters && result.lab_parameters.length > 0;
  const hasMeds = result.medicines && result.medicines.length > 0;

  return (
    <div className="space-y-6">
      {/* 1. Report Summary Card */}
      <TempleCard pillars>
        <ToranaArchHeader
          title="Plain-Language Summary"
          subtitle="What this report means in everyday words"
        />
        <div className="p-6 sm:p-7">
          <p className="text-lg sm:text-xl leading-relaxed text-ink font-medium">
            {result.summary}
          </p>
        </div>
      </TempleCard>

      {/* 2. Key Lab Parameters Grid */}
      {hasLabs && (
        <>
          <ShikharaDivider label="Lab Parameters Breakdown" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {result.lab_parameters.map((param, idx) => {
              const st = STATUS_STYLES[param.status] || STATUS_STYLES.normal;
              const Icon = st.icon;
              return (
                <TempleCard key={idx} className="p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-display text-xl font-bold text-kumkum">
                        {param.name}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border shrink-0 ${st.cls}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {st.label}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-2 my-2">
                      <span className="text-2xl font-bold text-ink">
                        {param.value}
                      </span>
                      <span className="text-sm font-medium text-ink/75">
                        {param.unit}
                      </span>
                      {param.reference_range && (
                        <span className="ml-auto text-xs text-ink/65 bg-sandstone-warm/70 px-2.5 py-1 rounded-lg border border-brass/25">
                          Ref: {param.reference_range}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-base text-ink/85 leading-relaxed border-t border-brass/25 pt-2.5">
                    {param.plain_meaning}
                  </p>
                </TempleCard>
              );
            })}
          </div>
        </>
      )}

      {/* 3. Medicine Dosage Dinacharya (Daily Schedule) */}
      {hasMeds && (
        <>
          <ShikharaDivider label="Medicine Dinacharya · Daily Schedule" />
          <TempleCard>
            <ToranaArchHeader
              title="Daily Medicine Schedule (दिनचर्या)"
              subtitle="Morning (Pratah), Afternoon (Madhyahna) & Night (Ratri) timings"
            />
            <div className="p-6 space-y-4">
              {result.medicines.map((med, idx) => {
                const food = FOOD_BADGES[med.food_instruction] || FOOD_BADGES.after_food;
                return (
                  <div
                    key={idx}
                    className="p-4 sm:p-5 rounded-xl bg-sandstone-ivory/80 border border-brass/40 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-saffron/15 text-saffron flex items-center justify-center shrink-0">
                          <Pill className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-display text-xl font-bold text-kumkum">
                            {med.name}
                          </h4>
                          <div className="text-sm text-ink/70">
                            Strength: <span className="font-semibold text-ink">{med.dosage}</span> · Code:{" "}
                            <span className="font-mono font-bold text-kumkum bg-sandstone-warm px-1.5 py-0.5 rounded">
                              {med.timing_code}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm font-semibold border ${food.cls}`}
                      >
                        <Utensils className="w-3.5 h-3.5" />
                        {food.label}
                      </span>
                    </div>

                    {/* Pratah / Madhyahna / Ratri Timeline */}
                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        { label: "Morning (Pratah)", active: med.morning, Icon: Sunrise },
                        { label: "Afternoon (Madhyahna)", active: med.afternoon, Icon: Sun },
                        { label: "Night (Ratri)", active: med.night, Icon: Moon },
                      ].map((slot) => (
                        <div
                          key={slot.label}
                          className={`flex items-center justify-center gap-2 py-2.5 px-2 rounded-lg border text-xs sm:text-sm font-semibold ${
                            slot.active
                              ? "bg-tulsi/10 border-tulsi/40 text-tulsi"
                              : "bg-sandstone-cream/60 border-brass/20 text-ink/40"
                          }`}
                        >
                          <slot.Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{slot.label}</span>
                        </div>
                      ))}
                    </div>

                    <p className="text-base text-ink/85">{med.purpose}</p>
                    {med.safety_note && (
                      <div className="flex items-start gap-2 text-sm text-sindoor bg-sindoor/5 border border-sindoor/25 rounded-lg p-2.5">
                        <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{med.safety_note}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </TempleCard>
        </>
      )}

      {/* 4. Safety Warnings & Doctor Questions Card */}
      <ShikharaDivider label="Safety & Next Doctor Visit" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <TempleCard className="border-kumkum/50">
          <ToranaArchHeader
            title="Important Safety Warnings"
            subtitle="What to avoid & watch out for"
          />
          <ul className="p-6 space-y-3">
            {(result.safety_warnings || []).map((warn, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 text-base text-ink leading-relaxed"
              >
                <ShieldAlert className="w-5 h-5 text-sindoor shrink-0 mt-1" />
                <span>{warn}</span>
              </li>
            ))}
          </ul>
        </TempleCard>

        <TempleCard>
          <ToranaArchHeader
            title="3 Questions for Your Doctor"
            subtitle="Take these to your next appointment"
          />
          <ul className="p-6 space-y-3">
            {(result.doctor_questions || []).map((q, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 text-base text-ink leading-relaxed"
              >
                <HelpCircle className="w-5 h-5 text-saffron shrink-0 mt-1" />
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </TempleCard>
      </div>
    </div>
  );
}
