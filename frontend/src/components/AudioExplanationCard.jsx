import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  ExternalLink,
  FileText,
  Film,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  Upload,
  Volume2,
} from "lucide-react";
import { TempleCard, ToranaArchHeader } from "./TempleMotifs";
import SwaraChakraVisualizer from "./SwaraChakraVisualizer";
import ReportQAModal from "./ReportQAModal";
import { MAYURA_LANGUAGES } from "./GopuramHeader";
import { getSarvamHeaders } from "../utils/apiKey";
import { useTheme } from "../context/ThemeContext";

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function AudioExplanationCard({
  result,
  uploadedFile,
  language,
  doctorGender,
  onDoctorGenderChange,
  isVoiceSwitching,
  onSttLatency,
  onDictateLatency,
  onTranslateLatency,
  onDubStatusChange,
  onDocTranslateStatus,
  onToast,
  qaOpen,
  onQaOpenChange,
  onBack,
  onNext,
}) {
  const { isDark } = useTheme();
  const audioRef = useRef(null);
  const criticalAudioRef = useRef(null);

  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceMapRef = useRef(new WeakMap());

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPlayingCritical, setIsPlayingCritical] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Output Script Toggle (Mayura v1)
  const [outputScript, setOutputScript] = useState("native");
  const [scriptSummary, setScriptSummary] = useState("");
  const [spokenAudioSrc, setSpokenAudioSrc] = useState("");
  const [translatingScript, setTranslatingScript] = useState(false);

  // Share with Family Popover & Content Studio Dubbing
  const [shareOpen, setShareOpen] = useState(false);
  const [dubTargets, setDubTargets] = useState(["mr-IN", "ta-IN"]);
  const [dubJob, setDubJob] = useState(null);
  const [startingDub, setStartingDub] = useState(false);
  const [docTranslating, setDocTranslating] = useState(false);

  const isMayuraLang = MAYURA_LANGUAGES.some((l) => l.code === language);

  useEffect(() => {
    setOutputScript("native");
    setScriptSummary("");
    setSpokenAudioSrc("");
  }, [result?.session_id, language]);

  const mainAudioSrc = useMemo(() => {
    if (spokenAudioSrc) return spokenAudioSrc;
    if (!result?.audio_base64) return "";
    return `data:${result.audio_mime_type || "audio/wav"};base64,${result.audio_base64}`;
  }, [result, spokenAudioSrc]);

  const criticalAudioSrc = useMemo(() => {
    if (!result?.critical_audio_base64) return "";
    return `data:${result.audio_mime_type || "audio/wav"};base64,${result.critical_audio_base64}`;
  }, [result]);

  const connectAnalyser = useCallback((el) => {
    if (!el) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    if (!analyserRef.current) {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;
      analyser.connect(ctx.destination);
      analyserRef.current = analyser;
    }

    if (!sourceMapRef.current.has(el)) {
      try {
        const src = ctx.createMediaElementSource(el);
        src.connect(analyserRef.current);
        sourceMapRef.current.set(el, src);
      } catch {}
    }
  }, []);

  useEffect(() => {
    setIsPlaying(false);
    setIsPlayingCritical(false);
    setCurrentTime(0);
    setDuration(0);
  }, [mainAudioSrc]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = playbackRate;
    if (criticalAudioRef.current) criticalAudioRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (criticalAudioRef.current && !criticalAudioRef.current.paused) {
      criticalAudioRef.current.pause();
      setIsPlayingCritical(false);
    }
    if (el.paused) {
      connectAnalyser(el);
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const playCriticalClip = () => {
    const crit = criticalAudioRef.current;
    if (!crit) return;
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
    connectAnalyser(crit);
    crit.currentTime = 0;
    crit
      .play()
      .then(() => setIsPlayingCritical(true))
      .catch(() => {});
  };

  const handleOutputScriptChange = async (mode) => {
    setOutputScript(mode);
    if (mode === "native") {
      setScriptSummary("");
      setSpokenAudioSrc("");
      return;
    }
    setTranslatingScript(true);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: getSarvamHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          text: result.summary,
          source_language: language,
          target_language: language,
          output_script: mode,
          speaker_gender: doctorGender,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Script conversion failed.");
      }
      const data = await res.json();
      setScriptSummary(data.translated_text);
      onTranslateLatency?.(data.translate_ms);

      if (mode === "spoken-form-in-native" && data.translated_text) {
        const ttsRes = await fetch("/api/tts/replay", {
          method: "POST",
          headers: getSarvamHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            text: data.translated_text,
            language,
            voice_preset: result.voice_preset || "warm_doctor",
            doctor_gender: doctorGender,
          }),
        });
        if (ttsRes.ok) {
          const ttsData = await ttsRes.json();
          setSpokenAudioSrc(
            `data:${ttsData.audio_mime_type || "audio/wav"};base64,${ttsData.audio_base64}`
          );
        }
      } else {
        setSpokenAudioSrc("");
      }
    } catch (err) {
      onToast?.({ type: "error", message: err.message });
      setOutputScript("native");
      setSpokenAudioSrc("");
    } finally {
      setTranslatingScript(false);
    }
  };

  const handleWhatsAppShare = () => {
    const safety = result.critical_safety_script
      ? `\n\n⚠️ ${result.critical_safety_script}`
      : "";
    const msg = `🙏 *SwasthyaVaani Health Explanation* (${result.language_label})\n\n${scriptSummary || result.summary}${safety}\n\n_Shared via SwasthyaVaani_`;
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    onToast?.({ type: "success", message: "Summary ready for WhatsApp!" });
  };

  const handleDownloadAudio = () => {
    if (!result?.audio_base64) return;
    const byteChars = atob(result.audio_base64);
    const byteNums = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) {
      byteNums[i] = byteChars.charCodeAt(i);
    }
    const blob = new Blob([new Uint8Array(byteNums)], {
      type: result.audio_mime_type || "audio/wav",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "SwasthyaVaani_Explanation.wav";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast?.({ type: "success", message: "Voice note downloaded!" });
  };

  const handleTranslateDocument = async () => {
    if (!uploadedFile) {
      onToast?.({ type: "error", message: "Re-upload the PDF/image to run Document Translation." });
      return;
    }
    setDocTranslating(true);
    try {
      const fd = new FormData();
      fd.append("file", uploadedFile);
      fd.append("target_language", language);
      const res = await fetch("/api/translate/document", {
        method: "POST",
        headers: getSarvamHeaders(),
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Document translation failed.");
      onDocTranslateStatus?.("live", data.job_id || "Submitted");
      onToast?.({
        type: "success",
        message: `Translated document job started (${data.job_id || "active"})!`,
      });
    } catch (err) {
      onToast?.({ type: "error", message: err.message });
    } finally {
      setDocTranslating(false);
    }
  };

  const handleStartDub = async () => {
    if (dubTargets.length === 0) {
      onToast?.({ type: "error", message: "Select at least 1 target language." });
      return;
    }
    setStartingDub(true);
    try {
      const res = await fetch("/api/content-studio/dub", {
        method: "POST",
        headers: getSarvamHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          audio_base64: result.audio_base64,
          source_language: language,
          target_languages: dubTargets,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Could not start Dubbing job.");
      setDubJob({ job_id: data.job_id, status: data.status, progress: 10, downloads: {} });
      onDubStatusChange?.("live", `Job ${data.job_id}`);
      onToast?.({ type: "success", message: `Family Dub job started (${data.job_id})` });

      // Poll live-status
      const timer = setInterval(async () => {
        try {
          const stRes = await fetch(`/api/content-studio/dub/${data.job_id}`, {
            headers: getSarvamHeaders(),
          });
          if (!stRes.ok) return;
          const st = await stRes.json();
          setDubJob(st);
          if (["completed", "succeeded", "failed"].includes(st.status.toLowerCase())) {
            clearInterval(timer);
          }
        } catch {}
      }, 3500);
    } catch (err) {
      onToast?.({ type: "error", message: err.message });
    } finally {
      setStartingDub(false);
    }
  };

  const activeSpeaking = isPlaying || isPlayingCritical;
  const isMedical = result.is_medical_document !== false;
  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const nextLabel =
    result.report_type === "prescription"
      ? "View Medicine Schedule"
      : "View Lab Parameters Breakdown";

  const prism = result.prism_triage;

  return (
    <>
      <TempleCard
        pillars
        className="lg:h-full lg:max-h-[calc(100vh-156px)] flex flex-col overflow-hidden step-enter"
      >
        <ToranaArchHeader
          title="Empathetic Voice Explanation"
          subtitle={`Spoken in ${result.language_label} · ${
            result.voice_preset === "gentle_caregiver"
              ? "Gentle Caregiver"
              : "Warm Family Doctor"
          }`}
          badge={`Bulbul v4 Pro · ${result.telemetry.model_versions?.tts || "TTS"}`}
        />

        <audio
          ref={audioRef}
          crossOrigin="anonymous"
          src={mainAudioSrc}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onEnded={() => setIsPlaying(false)}
        />
        {criticalAudioSrc && (
          <audio
            ref={criticalAudioRef}
            crossOrigin="anonymous"
            src={criticalAudioSrc}
            onEnded={() => setIsPlayingCritical(false)}
          />
        )}

        {/* Scrollable Card Body */}
        <div className="flex-1 min-h-0 overflow-y-auto temple-scroll px-4 sm:px-8 py-3.5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Left: Swara Chakra Player */}
            <div className="lg:col-span-5 rounded-2xl bg-[var(--sv-card-subtle)] border border-[var(--sv-border)] p-3.5 flex flex-col justify-between gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sv-text-primary)]">
                  <Volume2 className="w-3.5 h-3.5 text-[var(--sv-text-accent)]" />
                  <span>Swara Chakra</span>
                </span>

                <div className="inline-flex items-center bg-[var(--sv-input-bg)] border border-[var(--sv-border)] rounded-full p-0.5">
                  <button
                    type="button"
                    disabled={isVoiceSwitching}
                    onClick={() => onDoctorGenderChange("male")}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all ${
                      doctorGender === "male"
                        ? "bg-[var(--sv-btn-green)] text-white shadow-sm"
                        : "text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)]"
                    }`}
                  >
                    👨‍⚕️ Male Doctor
                  </button>
                  <button
                    type="button"
                    disabled={isVoiceSwitching}
                    onClick={() => onDoctorGenderChange("female")}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all ${
                      doctorGender === "female"
                        ? "bg-[var(--sv-btn-green)] text-white shadow-sm"
                        : "text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)]"
                    }`}
                  >
                    👩‍⚕️ Female Doctor
                  </button>
                </div>
              </div>

              <SwaraChakraVisualizer
                analyserRef={analyserRef}
                isPlaying={activeSpeaking}
                isSwitching={isVoiceSwitching}
                doctorGender={doctorGender}
                isDark={isDark}
                onTogglePlay={togglePlay}
              />

              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex-1 h-2 bg-[var(--sv-border)] rounded-full overflow-hidden cursor-pointer"
                    onClick={(e) => {
                      const el = audioRef.current;
                      if (!el || !duration) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                      el.currentTime = ratio * duration;
                    }}
                  >
                    <div
                      className="h-full bg-[var(--sv-btn-green)] transition-all duration-150"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <span className="text-[11px] font-semibold text-[var(--sv-text-muted)] tabular-nums shrink-0">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-1 bg-[var(--sv-input-bg)] border border-[var(--sv-border)] rounded-lg p-1">
                  {[
                    { rate: 0.85, label: "0.85x Slow" },
                    { rate: 1.0, label: "1.0x Normal" },
                    { rate: 1.15, label: "1.15x" },
                  ].map((opt) => (
                    <button
                      key={opt.rate}
                      type="button"
                      onClick={() => setPlaybackRate(opt.rate)}
                      className={`flex-1 px-2 py-1 rounded-md text-xs font-semibold transition-all ${
                        playbackRate === opt.rate
                          ? "bg-[var(--sv-btn-green)] text-white shadow-sm"
                          : "text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Summary + Prism Triage Badge + Output Script + Share with Family */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-3 rounded-2xl bg-[var(--sv-card-subtle)] border border-[var(--sv-border)] p-4 sm:p-5 relative">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--sv-text-accent-small)]">
                      Unified Plain-Language Summary
                    </span>
                    {prism && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--sv-success-bg)] border border-[var(--sv-success-border)] text-[var(--sv-success)]">
                        <Sparkles className="w-2.5 h-2.5" />
                        Triage: {Math.round(prism.urgency_confidence * 100)}% ·{" "}
                        {prism.urgency_level.replace("_", " ")}
                      </span>
                    )}
                  </div>

                  {/* Share with Family Popover Trigger & Quick Actions */}
                  <div className="flex items-center gap-1.5 relative">
                    <button
                      type="button"
                      onClick={handleWhatsAppShare}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--sv-input-bg)] hover:bg-[var(--sv-btn-green-soft)] border border-[var(--sv-border)] hover:border-[var(--sv-btn-green)] text-[var(--sv-text-primary)] hover:text-[var(--sv-btn-green)] text-[11px] font-semibold transition-colors"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadAudio}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--sv-input-bg)] hover:bg-[var(--sv-card-hover)] border border-[var(--sv-border)] text-[var(--sv-text-primary)] text-[11px] font-semibold transition-colors"
                    >
                      <Download className="w-3 h-3" />
                      <span>Save Audio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareOpen((v) => !v)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--sv-warning-bg)] border border-[var(--sv-text-accent)]/50 text-[var(--sv-text-accent-small)] text-[11px] font-semibold transition-colors"
                    >
                      <Film className="w-3 h-3" />
                      <span>Family Pack</span>
                    </button>
                  </div>
                </div>

                {/* Output Script Toggle (Mayura v1) */}
                {isMayuraLang && isMedical && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[var(--sv-text-muted)]">Script:</span>
                    {[
                      { id: "native", label: "Native Script" },
                      { id: "roman", label: "Roman (Hinglish)" },
                      { id: "spoken-form-in-native", label: "Spoken Form" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={translatingScript}
                        onClick={() => handleOutputScriptChange(opt.id)}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border transition-all ${
                          outputScript === opt.id
                            ? "bg-[var(--sv-btn-green)] text-white border-[var(--sv-btn-green)]"
                            : "bg-[var(--sv-input-bg)] text-[var(--sv-text-muted)] border-[var(--sv-border)] hover:text-[var(--sv-text-primary)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                    {translatingScript && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--sv-text-accent)]" />
                    )}
                  </div>
                )}

                {/* Share with Family Popover (Content Studio Dub + Document Translate) */}
                {shareOpen && (
                  <div className="rounded-xl bg-[var(--sv-input-bg)] border border-[var(--sv-border)] p-3 shadow-md space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[var(--sv-text-primary)]">
                        Create Multi-Language Family Dub (Content Studio)
                      </span>
                      <a
                        href="https://studio.sarvam.ai"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--sv-text-accent-small)] hover:underline font-semibold"
                      >
                        Open Content Studio <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {["hi-IN", "mr-IN", "ta-IN", "te-IN", "kn-IN", "bn-IN", "gu-IN"].map(
                        (code) => {
                          const active = dubTargets.includes(code);
                          return (
                            <button
                              key={code}
                              type="button"
                              onClick={() =>
                                setDubTargets((prev) =>
                                  prev.includes(code)
                                    ? prev.filter((c) => c !== code)
                                    : prev.length < 4
                                    ? [...prev, code]
                                    : prev
                                )
                              }
                              className={`px-2 py-0.5 rounded-full border font-semibold ${
                                active
                                  ? "bg-[var(--sv-btn-green)] text-white border-[var(--sv-btn-green)]"
                                  : "bg-[var(--sv-card-subtle)] text-[var(--sv-text-primary)] border-[var(--sv-border)]"
                              }`}
                            >
                              {code.replace("-IN", "")}
                            </button>
                          );
                        }
                      )}
                    </div>

                    <p className="text-[11px] text-[var(--sv-text-muted)]">
                      Pay-as-you-go Dubbing API billing applies per source minute × target language.
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={startingDub}
                        onClick={handleStartDub}
                        className="px-3 py-1.5 rounded-full bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] text-white font-semibold inline-flex items-center gap-1.5"
                      >
                        {startingDub && <Loader2 className="w-3 h-3 animate-spin" />}
                        <span>Start Family Dub</span>
                      </button>

                      <button
                        type="button"
                        disabled={docTranslating}
                        onClick={handleTranslateDocument}
                        className="px-3 py-1.5 rounded-full bg-[var(--sv-input-bg)] border border-[var(--sv-border-strong)] text-[var(--sv-text-primary)] hover:bg-[var(--sv-card-subtle)] font-semibold inline-flex items-center gap-1.5"
                      >
                        <FileText className="w-3 h-3 text-[var(--sv-text-accent-small)]" />
                        <span>{docTranslating ? "Starting…" : "Download Translated Report"}</span>
                      </button>
                    </div>

                    {dubJob && (
                      <div className="text-[11px] bg-[var(--sv-card-subtle)] rounded-lg px-2.5 py-1.5 text-[var(--sv-text-primary)]">
                        Dubbing Job <code>{dubJob.job_id}</code>: <strong>{dubJob.status}</strong> ({dubJob.progress}%)
                      </div>
                    )}
                  </div>
                )}

                <p className="text-base sm:text-lg leading-relaxed text-[var(--sv-text-primary)] font-medium">
                  {scriptSummary || result.summary}
                </p>
              </div>

              {result.critical_safety_script && (
                <div className="rounded-xl bg-[var(--sv-danger-bg)] border border-[var(--sv-danger-border)] p-3 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2 text-xs sm:text-sm text-[var(--sv-danger)] font-medium flex-1 min-w-[200px]">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[var(--sv-danger)]" />
                    <span>{result.critical_safety_script}</span>
                  </div>
                  <button
                    type="button"
                    onClick={playCriticalClip}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--sv-input-bg)] hover:bg-[var(--sv-card-hover)] text-[var(--sv-danger)] border border-[var(--sv-danger-border)] text-xs font-semibold transition-colors shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>
                      {isPlayingCritical ? "Playing…" : "Replay Safety Note"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="shrink-0 px-4 sm:px-8 pb-3.5 pt-3 border-t border-[var(--sv-divider)] bg-[var(--sv-card-bg)] relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          {isMedical ? (
            <>
              <button
                type="button"
                onClick={onBack}
                className="h-10 px-4 rounded-full inline-flex items-center justify-center gap-1.5 border border-[var(--sv-border-strong)] bg-[var(--sv-input-bg)] hover:bg-[var(--sv-card-subtle)] text-sm font-medium text-[var(--sv-text-primary)] hover:-translate-y-0.5 transition-all shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Upload</span>
              </button>

              <button
                type="button"
                onClick={() => onQaOpenChange(true)}
                className="h-10 px-4 rounded-full inline-flex items-center justify-center gap-2 bg-[var(--sv-btn-green-soft)] border border-[var(--sv-btn-green)] text-[var(--sv-btn-green)] hover:opacity-90 text-sm font-medium shadow-sm hover:-translate-y-0.5 transition-all shrink-0"
              >
                <MessageSquareText className="w-4 h-4 text-[var(--sv-btn-green)]" />
                <span>Ask About This Report</span>
              </button>

              <button
                type="button"
                onClick={onNext}
                className="h-10 px-4 rounded-full inline-flex items-center justify-center gap-2 bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] active:bg-[var(--sv-btn-green-active)] text-white text-sm font-medium shadow-sm hover:-translate-y-0.5 transition-all shrink-0"
              >
                <span>{nextLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <div className="w-full flex justify-center">
              <button
                type="button"
                onClick={onBack}
                className="h-10 px-6 rounded-full inline-flex items-center justify-center gap-2 bg-[var(--sv-btn-green)] hover:bg-[var(--sv-btn-green-hover)] active:bg-[var(--sv-btn-green-active)] text-white text-sm font-semibold shadow-sm hover:-translate-y-0.5 transition-all"
              >
                <Upload className="w-4 h-4" />
                <span>Upload a Valid Medical Report</span>
              </button>
            </div>
          )}
        </div>
      </TempleCard>

      {isMedical && (
        <ReportQAModal
          open={qaOpen}
          onClose={() => onQaOpenChange(false)}
          result={result}
          language={language}
          doctorGender={doctorGender}
          onToast={onToast}
          onSttLatency={onSttLatency}
          onDictateLatency={onDictateLatency}
        />
      )}
    </>
  );
}
