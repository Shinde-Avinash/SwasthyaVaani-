import React, { useEffect, useState } from "react";
import { Check, Eye, EyeOff, KeyRound, Trash2, X } from "lucide-react";
import { TempleCard, ToranaArchHeader } from "./TempleMotifs";
import { clearSarvamKey, getSavedSarvamKey, saveSarvamKey } from "../utils/apiKey";

export default function SettingsModal({ open, onClose, onKeyUpdated }) {
  const [value, setValue] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      setValue(getSavedSarvamKey());
      setShowKey(false);
      setSavedNotice(false);
    }
  }, [open]);

  if (!open) return null;

  const handleSave = (e) => {
    e.preventDefault();
    saveSarvamKey(value);
    onKeyUpdated(Boolean(value.trim()));
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 650);
  };

  const handleClear = () => {
    clearSarvamKey();
    setValue("");
    onKeyUpdated(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#231C16]/45 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sarvam API Key Settings"
    >
      <TempleCard pillars className="max-w-lg w-full overflow-hidden shadow-2xl step-enter">
        <ToranaArchHeader
          title="Sarvam API Settings"
          subtitle="Bring Your Own Key (BYOK)"
          leftAction={<KeyRound className="w-4 h-4 text-[#C85A17] shrink-0" />}
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="absolute top-3 right-3 z-20 p-1.5 rounded-lg bg-[#FFFDF8]/90 border border-[#C49A45]/45 text-[#7A1C1C] hover:bg-[#F7EFE0] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <form onSubmit={handleSave} className="p-5 sm:p-6 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="sarvam-api-key-input"
              className="block text-xs font-bold uppercase tracking-wider text-[#7A1C1C]"
            >
              Sarvam API Key
            </label>
            <div className="relative flex items-center">
              <input
                id="sarvam-api-key-input"
                type={showKey ? "text" : "password"}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="sk_..."
                className="w-full pr-10 pl-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#C49A45]/60 text-sm text-[#1E1610] focus:outline-none focus:border-[#C85A17]"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                aria-label={showKey ? "Hide API key" : "Show API key"}
                className="absolute right-2.5 p-1 text-[#5C4938] hover:text-[#7A1C1C]"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-[#5C4938] leading-relaxed">
              Your API key is stored locally in your browser (<code>localStorage</code>) and sent only to process your requests. It is never shared.
            </p>
          </div>

          {savedNotice && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1B6B4A] bg-[#1B6B4A]/10 border border-[#1B6B4A]/30 rounded-lg px-3 py-2">
              <Check className="w-4 h-4" />
              <span>Sarvam API key saved locally!</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E4D1B0]">
            <button
              type="button"
              onClick={handleClear}
              className="h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 border border-[#A62323]/35 bg-[#FDF2F2] hover:bg-[#FDE8E8] text-xs font-semibold text-[#8B1E1E] transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Key</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-full border border-[#DFC9A3] bg-[#FAF5EB] hover:bg-[#F2E8D5] text-xs font-semibold text-[#7A1C1C] transition-colors"
              >
                Close
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-full bg-gradient-to-r from-[#7A1C1C] to-[#C85A17] hover:opacity-95 text-white text-xs font-semibold shadow-sm transition-all"
              >
                Save Key
              </button>
            </div>
          </div>
        </form>
      </TempleCard>
    </div>
  );
}
