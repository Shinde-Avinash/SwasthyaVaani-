import React, { useRef, useState } from "react";
import { Heart, Stethoscope, Upload } from "lucide-react";
import { TempleCard, ToranaArchHeader } from "./TempleMotifs";

export default function UploadMandapa({
  voicePreset,
  onVoicePresetChange,
  onAnalyzeFile,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files) => {
    const file = files?.[0];
    if (!file) return;
    onAnalyzeFile(file);
  };

  return (
    <TempleCard
      pillars
      className="lg:h-full lg:max-h-[calc(100vh-156px)] flex flex-col justify-between overflow-hidden step-enter"
    >
      <ToranaArchHeader
        title="Upload Lab Report or Prescription"
        subtitle="Upload a photo or PDF for a calm, plain-language voice explanation"
        badge="Step 1 · Upload"
      />

      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-10 py-5 gap-4 min-h-0">
        {/* Centered Pill Voice Tone Selector */}
        <div className="mx-auto inline-flex flex-wrap items-center justify-center gap-2 bg-[var(--sv-card-subtle)] border border-[var(--sv-border)] rounded-full p-1.5 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--sv-text-accent-small)] pl-2.5 pr-1">
            Voice Tone:
          </span>
          <button
            type="button"
            onClick={() => onVoicePresetChange("warm_doctor")}
            title="Standard, reassuring doctor pace (Default)"
            className={`h-8 inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs sm:text-sm font-medium transition-all ${
              voicePreset === "warm_doctor"
                ? "bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] text-white shadow-sm"
                : "text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)]"
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Warm Family Doctor</span>
            <span className="hidden sm:inline text-[11px] opacity-90 font-normal">
              · Default · Normal pace
            </span>
          </button>

          <button
            type="button"
            onClick={() => onVoicePresetChange("gentle_caregiver")}
            title="Slower, extra-clear pace designed for elderly listeners"
            className={`h-8 inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs sm:text-sm font-medium transition-all ${
              voicePreset === "gentle_caregiver"
                ? "bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] text-white shadow-sm"
                : "text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)]"
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Gentle Caregiver</span>
            <span className="hidden sm:inline text-[11px] opacity-90 font-normal">
              · Slower for elders
            </span>
          </button>
        </div>

        {/* Center-Aligned Sky-Mist Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              fileInputRef.current?.click();
            }
          }}
          className={`w-full flex-1 max-h-[260px] border-2 border-dashed rounded-2xl py-6 px-6 transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2.5 ${
            isDragging
              ? "border-[var(--sv-btn-green)] bg-[var(--sv-btn-green-soft)] shadow-inner"
              : "border-[var(--sv-border-strong)] bg-[var(--sv-card-subtle)] hover:bg-[var(--sv-card-hover)] hover:border-[var(--sv-btn-green)]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />

          <div className="w-11 h-11 rounded-full bg-[var(--sv-btn-green-soft)] border border-[var(--sv-btn-green)]/30 text-[var(--sv-btn-green)] flex items-center justify-center shadow-sm">
            <Upload className="w-5 h-5" />
          </div>

          <p className="font-display text-xl sm:text-2xl font-bold text-[var(--sv-text-primary)] leading-snug">
            Drop your Lab Report or Prescription here
          </p>

          <p className="text-xs sm:text-sm text-[var(--sv-text-muted)]">
            Supports <strong className="text-[var(--sv-text-primary)]">JPG, PNG, or PDF</strong> · Instant empathetic voice & visual breakdown
          </p>

          <span className="mt-1 h-10 px-5 rounded-full inline-flex items-center gap-2 bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] text-white text-sm font-medium shadow-[0_4px_14px_rgba(8,158,38,0.25)] transition-colors">
            Choose Medical Document
          </span>
        </div>

        {/* Subtle Double Rule */}
        <div className="w-full tala-rule pt-2 flex items-center justify-between text-xs text-[var(--sv-text-muted)]">
          <span>Powered by Sarvam Document AI · Sarvam 105B · Bulbul v4 Pro</span>
          <span className="hidden sm:inline text-[var(--sv-text-accent-small)] font-medium">Private & Educational</span>
        </div>
      </div>
    </TempleCard>
  );
}
