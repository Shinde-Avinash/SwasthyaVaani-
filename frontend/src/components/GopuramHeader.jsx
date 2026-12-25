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
  onGoHome,
  hasResult,
  hasCustomKey,
  onOpenSettings,
}) {
  return (
    <header className="no-print shrink-0 z-30 bg-[rgba(255,255,255,0.88)] backdrop-blur-md border-b border-[#D6E6EC] shadow-[0_4px_14px_rgba(20,43,52,0.06)]">
      <div className="max-w-6xl w-full mx-auto px-3 sm:px-6 min-h-[54px] py-1.5 flex flex-wrap items-center justify-between gap-2">
        {/* Clickable Brand Emblem -> Navigate to Home Page (Step 1) */}
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Go to SwasthyaVaani home page"
          className="flex items-center gap-2 min-w-0 cursor-pointer hover:opacity-85 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#089E26]/40 rounded-lg px-1 py-0.5 text-left"
        >
          <LotusStethoscopeEmblem className="w-8 h-8 shrink-0" />
          <div className="flex items-baseline gap-2 truncate">
            <span className="font-display text-lg sm:text-2xl font-bold text-[#36281F] leading-none">
              SwasthyaVaani
            </span>
            <span className="hidden sm:inline text-xs font-semibold text-[#EE8828]">
              स्वास्थ्यवाणी
            </span>
          </div>
        </button>

        {/* Language Selector + View Tabs + Settings Gear */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[#FFFFFF] border border-[#D6E6EC] hover:bg-[#F1F7FA] rounded-lg px-2 py-1 shadow-sm transition-colors">
            <Languages className="w-3.5 h-3.5 text-[#D67215] shrink-0" />
            <label htmlFor="language-select" className="sr-only">
              Select Language
            </label>
            <select
              id="language-select"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="bg-transparent text-xs sm:text-sm font-semibold text-[#36281F] focus:outline-none cursor-pointer max-w-[130px] sm:max-w-none"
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
            className="flex items-center bg-[#F1F7FA] p-0.5 rounded-lg border border-[#D6E6EC]"
          >
            <button
              type="button"
              onClick={() => onTabChange("patient")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                activeTab === "patient"
                  ? "bg-[#089E26] hover:bg-[#067D1E] text-white shadow-sm"
                  : "text-[#6A584C] hover:text-[#36281F]"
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
                  ? "bg-[#089E26] hover:bg-[#067D1E] text-white shadow-sm"
                  : "text-[#6A584C] hover:text-[#36281F]"
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Beta Tester Lab</span>
              <span className="sm:hidden">Lab</span>
              {hasResult && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#089E26]" title="Telemetry Ready" />
              )}
            </button>
          </nav>

          {/* Settings (BYOK) Gear Button */}
          <button
            type="button"
            onClick={onOpenSettings}
            title={hasCustomKey ? "Sarvam API Key configured" : "Add your Sarvam API Key"}
            aria-label="Sarvam API Key Settings"
            className="relative p-1.5 rounded-lg bg-[#FFFFFF] border border-[#D6E6EC] text-[#36281F] hover:bg-[#F1F7FA] shadow-sm transition-colors"
          >
            <Settings className="w-4 h-4" />
            <span
              className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full border border-[#FFFFFF] ${
                hasCustomKey ? "bg-[#089E26]" : "bg-[#D67215]"
              }`}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
