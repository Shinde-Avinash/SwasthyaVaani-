import React from "react";
import { FlaskConical, HeartHandshake, Languages, Moon, Settings, Sun } from "lucide-react";
import { LotusStethoscopeEmblem } from "./TempleMotifs";
import { useTheme } from "../context/ThemeContext";

export const MAYURA_LANGUAGES = [
  { code: "hi-IN", label: "हिन्दी (Hindi)" },
  { code: "mr-IN", label: "मराठी (Marathi)" },
  { code: "ta-IN", label: "தமிழ் (Tamil)" },
  { code: "te-IN", label: "తెలుగు (Telugu)" },
  { code: "kn-IN", label: "ಕನ್ನಡ (Kannada)" },
  { code: "bn-IN", label: "বাংলা (Bengali)" },
  { code: "gu-IN", label: "ગુજરાતી (Gujarati)" },
  { code: "ml-IN", label: "മലയാളം (Malayalam)" },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "od-IN", label: "ଓଡ଼ିଆ (Odia)" },
  { code: "en-IN", label: "Indian English" },
];

export const TRANSLATE_V1_LANGUAGES = [
  { code: "as-IN", label: "অসমীয়া (Assamese)" },
  { code: "brx-IN", label: "बड़ो (Bodo)" },
  { code: "doi-IN", label: "डोगरी (Dogri)" },
  { code: "kok-IN", label: "कोंकणी (Konkani)" },
  { code: "ks-IN", label: "कॉशुर (Kashmiri)" },
  { code: "mai-IN", label: "मैथिली (Maithili)" },
  { code: "mni-IN", label: "মৈতৈলোন্ (Manipuri)" },
  { code: "ne-IN", label: "नेपाली (Nepali)" },
  { code: "sa-IN", label: "संस्कृतम् (Sanskrit)" },
  { code: "sat-IN", label: "ᱥᱟᱱᱛᱟᱲᱤ (Santali)" },
  { code: "sd-IN", label: "सिंधी (Sindhi)" },
  { code: "ur-IN", label: "اردو (Urdu)" },
];

export const LANGUAGES = [...MAYURA_LANGUAGES, ...TRANSLATE_V1_LANGUAGES];

export default function GopuramHeader({
  language,
  onLanguageChange,
  activeTab,
  onTabChange,
  onGoHome,
  hasResult,
  hasCustomKey,
  onOpenSettings,
  isLocked = false,
}) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="no-print shrink-0 z-30 bg-[var(--sv-surface-glass)] backdrop-blur-md border-b border-[var(--sv-border)] shadow-[var(--sv-shadow-soft)]">
      <div className="max-w-6xl w-full mx-auto px-3 sm:px-6 min-h-[54px] py-1.5 flex flex-wrap items-center justify-between gap-2">
        {/* Clickable Brand Emblem -> Navigate to Home Page (Step 1) */}
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Go to SwasthyaVaani home page"
          className="flex items-center gap-2 min-w-0 cursor-pointer hover:opacity-85 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sv-btn-green)]/40 rounded-lg px-1 py-0.5 text-left"
        >
          <LotusStethoscopeEmblem className="w-8 h-8 shrink-0" />
          <div className="flex items-baseline gap-2 truncate">
            <span className="font-display text-lg sm:text-2xl font-bold text-[var(--sv-text-primary)] leading-none">
              SwasthyaVaani
            </span>
            <span className="hidden sm:inline text-xs font-semibold text-[var(--sv-text-accent)]">
              स्वास्थ्यवाणी
            </span>
          </div>
        </button>

        {/* Language Selector + View Tabs + Theme Toggle + Settings Gear */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[var(--sv-input-bg)] border border-[var(--sv-border)] hover:bg-[var(--sv-card-subtle)] rounded-lg px-2 py-1 shadow-sm transition-colors">
            <Languages className="w-3.5 h-3.5 text-[var(--sv-text-accent-small)] shrink-0" />
            <label htmlFor="language-select" className="sr-only">
              Select Language
            </label>
            <select
              id="language-select"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="bg-transparent text-xs sm:text-sm font-semibold text-[var(--sv-text-primary)] focus:outline-none cursor-pointer max-w-[130px] sm:max-w-none"
            >
              <optgroup label="Core Languages (Mayura v1)">
                {MAYURA_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="More Indian Languages">
                {TRANSLATE_V1_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <nav
            aria-label="Workspace Views"
            className="flex items-center bg-[var(--sv-card-subtle)] p-0.5 rounded-lg border border-[var(--sv-border)]"
          >
            <button
              type="button"
              onClick={() => onTabChange("patient")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                activeTab === "patient"
                  ? "bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] text-white shadow-sm"
                  : "text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)]"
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
                  ? "bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] text-white shadow-sm"
                  : "text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)]"
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Beta Tester Lab</span>
              <span className="sm:hidden">Lab</span>
              {hasResult && (
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sv-progress-green)]" title="Telemetry Ready" />
              )}
            </button>
          </nav>

          {/* Light / Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            disabled={isLocked}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className="w-9 h-9 rounded-full inline-flex items-center justify-center bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-[var(--sv-text-primary)] hover:bg-[var(--sv-card-subtle)] shadow-sm transition-all disabled:opacity-50 disabled:pointer-events-none"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-[var(--sv-text-accent)] transition-transform duration-300 rotate-0" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--sv-text-primary)] transition-transform duration-300 rotate-0" />
            )}
          </button>

          {/* Settings (BYOK) Gear Button */}
          <button
            type="button"
            onClick={onOpenSettings}
            title={hasCustomKey ? "Sarvam API Key configured" : "Add your Sarvam API Key"}
            aria-label="Sarvam API Key Settings"
            className="relative w-9 h-9 rounded-full inline-flex items-center justify-center bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-[var(--sv-text-primary)] hover:bg-[var(--sv-card-subtle)] shadow-sm transition-colors"
          >
            <Settings className="w-4 h-4" />
            <span
              className={`absolute top-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[var(--sv-input-bg)] ${
                hasCustomKey ? "bg-[var(--sv-progress-green)]" : "bg-[var(--sv-text-accent-small)]"
              }`}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
