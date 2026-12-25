import React from "react";
import { FlaskConical, HeartHandshake, Languages, Settings } from "lucide-react";
import { LotusStethoscopeEmblem } from "./TempleMotifs";

export const LANGUAGES = [
  { code: "hi-IN", label: "हिन्दी (Hindi)" },
  { code: "mr-IN", label: "मराठी (Marathi)" },
  { code: "ta-IN", label: "தமிழ் (Tamil)" },
  { code: "te-IN", label: "తెలుగు (Telugu)" },
  { code: "kn-IN", label: "ಕನ್ನಡ (Kannada)" },
  { code: "bn-IN", label: "বাংলা (Bengali)" },
  { code: "gu-IN", label: "ગુજરાતી (Gujarati)" },
  { code: "en-IN", label: "Indian English" },
];

export default function GopuramHeader({
  language,
  onLanguageChange,
  activeTab,
  onTabChange,
  hasResult,
  hasCustomKey,
  onOpenSettings,
}) {
  return (
    <header className="no-print shrink-0 z-30 bg-[#F8F2E4]/95 backdrop-blur-md border-b border-[#C49A45]/55 shadow-sm">
      <div className="h-[3px] w-full bg-gradient-to-r from-[#7A1C1C] via-[#C85A17] to-[#7A1C1C]" />

      <div className="max-w-6xl w-full mx-auto px-3 sm:px-6 min-h-[52px] py-1.5 flex flex-wrap items-center justify-between gap-2">
        {/* Brand Emblem */}
        <div className="flex items-center gap-2 min-w-0">
          <LotusStethoscopeEmblem className="w-8 h-8 shrink-0" />
          <div className="flex items-baseline gap-2 truncate">
            <h1 className="font-display text-lg sm:text-2xl font-bold text-[#7A1C1C] leading-none">
              SwasthyaVaani
            </h1>
            <span className="hidden sm:inline text-xs font-semibold text-[#C85A17]">
              स्वास्थ्यवाणी
            </span>
          </div>
        </div>

        {/* Language Selector + View Tabs + Settings Gear */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[#FFFDF8] border border-[#C49A45]/60 rounded-lg px-2 py-1 shadow-sm">
            <Languages className="w-3.5 h-3.5 text-[#C85A17] shrink-0" />
            <label htmlFor="language-select" className="sr-only">
              Select Language
            </label>
            <select
              id="language-select"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="bg-transparent text-xs sm:text-sm font-semibold text-[#1E1610] focus:outline-none cursor-pointer max-w-[130px] sm:max-w-none"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <nav
            aria-label="Workspace Views"
            className="flex items-center bg-[#EFE4CE] p-0.5 rounded-lg border border-[#C49A45]/45"
          >
            <button
              type="button"
              onClick={() => onTabChange("patient")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                activeTab === "patient"
                  ? "bg-[#7A1C1C] text-white shadow-sm"
                  : "text-[#5C4938] hover:text-[#7A1C1C]"
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>Patient Guide</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange("beta")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                activeTab === "beta"
                  ? "bg-[#C85A17] text-white shadow-sm"
                  : "text-[#5C4938] hover:text-[#C85A17]"
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Beta Tester Lab</span>
              <span className="sm:hidden">Lab</span>
              {hasResult && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#1B6B4A]" title="Telemetry Ready" />
              )}
            </button>
          </nav>

          {/* Settings (BYOK) Gear Button */}
          <button
            type="button"
            onClick={onOpenSettings}
            title={hasCustomKey ? "Sarvam API Key configured" : "Add your Sarvam API Key"}
            aria-label="Sarvam API Key Settings"
            className="relative p-1.5 rounded-lg bg-[#FFFDF8] border border-[#C49A45]/60 text-[#7A1C1C] hover:bg-[#F7EFE0] shadow-sm transition-colors"
          >
            <Settings className="w-4 h-4" />
            <span
              className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full border border-[#FFFDF8] ${
                hasCustomKey ? "bg-[#1B6B4A]" : "bg-[#B4690E]"
              }`}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
