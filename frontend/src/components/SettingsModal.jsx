import React, { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronRight, Eye, EyeOff, KeyRound, PhoneCall, ShieldCheck, Trash2, X } from "lucide-react";
import { TempleCard, ToranaArchHeader } from "./TempleMotifs";
import {
  clearSarvamKey,
  getSavedSarvamKey,
  getSavedVoiceAgentId,
  saveSarvamKey,
  saveVoiceAgentId,
} from "../utils/apiKey";

export default function SettingsModal({ open, onClose, onKeyUpdated }) {
  const [value, setValue] = useState("");
  const [agentId, setAgentId] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      setValue(getSavedSarvamKey());
      setAgentId(getSavedVoiceAgentId());
      setShowKey(false);
      setSavedNotice(false);
    }
  }, [open]);

  if (!open) return null;

  const handleSave = (e) => {
    e.preventDefault();
    saveSarvamKey(value);
    saveVoiceAgentId(agentId);
    onKeyUpdated(Boolean(value.trim()));
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 650);
  };

  const handleClear = () => {
    clearSarvamKey();
    saveVoiceAgentId("");
    setValue("");
    setAgentId("");
    onKeyUpdated(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--sv-overlay-bg)] backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sarvam API Key Settings"
    >
      <TempleCard pillars className="max-w-lg w-full overflow-hidden shadow-2xl step-enter">
        <ToranaArchHeader
          title="Sarvam API Settings"
          subtitle="Bring Your Own Key (BYOK)"
          leftAction={<KeyRound className="w-4 h-4 text-[var(--sv-text-accent)] shrink-0" />}
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="absolute top-3 right-3 z-20 p-1.5 rounded-lg bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-[var(--sv-text-primary)] hover:bg-[var(--sv-card-subtle)] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <form onSubmit={handleSave} className="p-5 sm:p-6 space-y-4">
          {/* Privacy / Data Residency Badge */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--sv-success-bg)] border border-[var(--sv-success-border)] text-xs font-medium text-[var(--sv-success)]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Inference hosted on Sarvam GPUs in India (Token Factory)</span>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="sarvam-api-key-input"
              className="block text-xs font-bold uppercase tracking-wider text-[var(--sv-text-accent-small)]"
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
                className="w-full pr-10 pl-3.5 py-2.5 rounded-xl bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-sm text-[var(--sv-text-primary)] focus:outline-none focus:border-[var(--sv-btn-green)]"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                aria-label={showKey ? "Hide API key" : "Show API key"}
                className="absolute right-2.5 p-1 text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)]"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-[var(--sv-text-muted)] leading-relaxed">
              Your API key is stored locally in your browser (<code>localStorage</code>) and sent only to process your requests. It is never shared.
            </p>
          </div>

          <div className="border border-[var(--sv-border)] rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="w-full px-3.5 py-2 bg-[var(--sv-card-subtle)] flex items-center justify-between text-xs font-semibold text-[var(--sv-text-primary)] hover:bg-[var(--sv-card-hover)] transition-colors"
            >
              <span>Advanced Integrations (Optional)</span>
              {showAdvanced ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
            {showAdvanced && (
              <div className="p-3.5 space-y-1.5 bg-[var(--sv-card-bg)] border-t border-[var(--sv-border)]">
                <label
                  htmlFor="sarvam-voice-agent-input"
                  className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--sv-text-accent-small)]"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Voice Agent ID (Samvaad)</span>
                </label>
                <input
                  id="sarvam-voice-agent-input"
                  type="text"
                  value={agentId}
                  onChange={(e) => setAgentId(e.target.value)}
                  placeholder="agent_... (for live PSTN follow-up calls)"
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--sv-input-bg)] border border-[var(--sv-border)] text-sm text-[var(--sv-text-primary)] focus:outline-none focus:border-[var(--sv-btn-green)]"
                />
              </div>
            )}
          </div>

          {savedNotice && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--sv-btn-green)] bg-[var(--sv-btn-green-soft)] border border-[var(--sv-btn-green)]/40 rounded-lg px-3 py-2">
              <Check className="w-4 h-4" />
              <span>Settings saved locally!</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--sv-divider)]">
            <button
              type="button"
              onClick={handleClear}
              className="h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 border border-[var(--sv-danger-border)] bg-[var(--sv-danger-bg)] hover:opacity-90 text-xs font-semibold text-[var(--sv-danger)] transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Key</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-full border border-[var(--sv-border-strong)] bg-[var(--sv-input-bg)] hover:bg-[var(--sv-card-subtle)] text-xs font-semibold text-[var(--sv-text-primary)] transition-colors"
              >
                Close
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-full bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] active:bg-[var(--sv-btn-green-active)] text-white text-xs font-semibold shadow-sm transition-all"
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
