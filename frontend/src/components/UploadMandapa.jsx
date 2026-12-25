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
        <div className="mx-auto inline-flex flex-wrap items-center justify-center gap-2 bg-[#F1F7FA] border border-[#D6E6EC] rounded-full p-1.5 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#D67215] pl-2.5 pr-1">
            Voice Tone:
          </span>
          <button
            type="button"
            onClick={() => onVoicePresetChange("warm_doctor")}
            className={`h-8 inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs sm:text-sm font-medium transition-all ${
              voicePreset === "warm_doctor"
                ? "bg-[#089E26] hover:bg-[#067D1E] text-white shadow-sm"
                : "text-[#6A584C] hover:text-[#36281F]"
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Warm Family Doctor</span>
            <span className="hidden sm:inline text-[11px] opacity-85 font-normal">
              · Calm & clear
            </span>
          </button>

          <button
            type="button"
            onClick={() => onVoicePresetChange("gentle_caregiver")}
            className={`h-8 inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs sm:text-sm font-medium transition-all ${
              voicePreset === "gentle_caregiver"
                ? "bg-[#089E26] hover:bg-[#067D1E] text-white shadow-sm"
                : "text-[#6A584C] hover:text-[#36281F]"
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Gentle Caregiver (Seniors)</span>
            <span className="hidden sm:inline text-[11px] opacity-85 font-normal">
              · Slower pace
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
              ? "border-[#089E26] bg-[#EAF7ED]/60 shadow-inner"
              : "border-[#A6C6D4] bg-[#F8FCFD] hover:bg-[#EDF6F9]/70 hover:border-[#089E26]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />

          <div className="w-11 h-11 rounded-full bg-[#EAF7ED] border border-[#089E26]/30 text-[#089E26] flex items-center justify-center shadow-sm">
            <Upload className="w-5 h-5" />
          </div>

          <p className="font-display text-xl sm:text-2xl font-bold text-[#36281F] leading-snug">
            Drop your Lab Report or Prescription here
          </p>

          <p className="text-xs sm:text-sm text-[#6A584C]">
            Supports <strong className="text-[#36281F]">JPG, PNG, or PDF</strong> · Instant empathetic voice & visual breakdown
          </p>

          <span className="mt-1 h-10 px-5 rounded-full inline-flex items-center gap-2 bg-[#089E26] hover:bg-[#067D1E] text-white text-sm font-medium shadow-[0_4px_14px_rgba(8,158,38,0.25)] transition-colors">
            Choose Medical Document
          </span>
        </div>

        {/* Subtle Double Rule */}
        <div className="w-full tala-rule pt-2 flex items-center justify-between text-xs text-[#6A584C]">
          <span>Powered by Sarvam Document AI · Sarvam 105B · Bulbul v4 Pro</span>
          <span className="hidden sm:inline text-[#D67215] font-medium">Private & Educational</span>
        </div>
      </div>
    </TempleCard>
  );
}
