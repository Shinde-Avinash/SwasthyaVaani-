import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  MessageSquareText,
  RotateCcw,
  Share2,
  ShieldAlert,
  Upload,
  Volume2,
} from "lucide-react";
import { TempleCard, ToranaArchHeader } from "./TempleMotifs";
import SwaraChakraVisualizer from "./SwaraChakraVisualizer";
import ReportQAModal from "./ReportQAModal";

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function AudioExplanationCard({
  result,
  language,
  doctorGender,
  onDoctorGenderChange,
  isVoiceSwitching,
  onToast,
  qaOpen,
  onQaOpenChange,
  onBack,
  onNext,
}) {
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

  const mainAudioSrc = useMemo(() => {
    if (!result?.audio_base64) return "";
    return `data:${result.audio_mime_type || "audio/wav"};base64,${result.audio_base64}`;
  }, [result]);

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
      } catch {
        // Already connected
      }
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
        .then(() => {
          setIsPlaying(true);
        })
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
      .then(() => {
        setIsPlayingCritical(true);
      })
      .catch(() => {});
  };

  const handleWhatsAppShare = () => {
    const safety = result.critical_safety_script
      ? `\n\n⚠️ ${result.critical_safety_script}`
      : "";
    const msg = `🙏 *SwasthyaVaani Health Explanation* (${result.language_label})\n\n${result.summary}${safety}\n\n_Shared via SwasthyaVaani_`;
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

  const activeSpeaking = isPlaying || isPlayingCritical;
  const isMedical = result.is_medical_document !== false;
  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const nextLabel =
    result.report_type === "prescription"
      ? "View Medicine Schedule"
      : "View Lab Parameters Breakdown";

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
            {/* Left: Swara Chakra Player (Rainbow & Starry Canvas preserved) */}
            <div className="lg:col-span-5 rounded-2xl bg-[#F1F7FA] border border-[#D6E6EC] p-3.5 flex flex-col justify-between gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#36281F]">
                  <Volume2 className="w-3.5 h-3.5 text-[#EE8828]" />
                  <span>Swara Chakra</span>
                </span>

                <div className="inline-flex items-center bg-[#FFFFFF] border border-[#D6E6EC] rounded-full p-0.5">
                  <button
                    type="button"
                    disabled={isVoiceSwitching}
                    onClick={() => onDoctorGenderChange("male")}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all ${
                      doctorGender === "male"
                        ? "bg-[#089E26] text-white shadow-sm"
                        : "text-[#6A584C] hover:text-[#36281F]"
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
                        ? "bg-[#089E26] text-white shadow-sm"
                        : "text-[#6A584C] hover:text-[#36281F]"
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
                onTogglePlay={togglePlay}
              />

              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex-1 h-2 bg-[#DCEAF0] rounded-full overflow-hidden cursor-pointer"
                    onClick={(e) => {
                      const el = audioRef.current;
                      if (!el || !duration) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                      el.currentTime = ratio * duration;
                    }}
                  >
                    <div
                      className="h-full bg-[#089E26] transition-all duration-150"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <span className="text-[11px] font-semibold text-[#6A584C] tabular-nums shrink-0">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-1 bg-[#FFFFFF] border border-[#D6E6EC] rounded-lg p-1">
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
                          ? "bg-[#089E26] text-white shadow-sm"
                          : "text-[#6A584C] hover:text-[#36281F]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Unified Plain-Language Summary + Share + Safety Note */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-3 rounded-2xl bg-[#F6FAFC] border border-[#D6E6EC] p-4 sm:p-5">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#D67215]">
                    Unified Plain-Language Summary
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleWhatsAppShare}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFFFF] hover:bg-[#EAF7ED] border border-[#CFE2E9] hover:border-[#089E26] text-[#36281F] hover:text-[#089E26] text-[11px] font-semibold transition-colors"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadAudio}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFFFF] hover:bg-[#E7F2F6] border border-[#CFE2E9] text-[#36281F] text-[11px] font-semibold transition-colors"
                    >
                      <Download className="w-3 h-3" />
                      <span>Save Audio</span>
                    </button>
                  </div>
                </div>

                <p className="text-base sm:text-lg leading-relaxed text-[#36281F] font-medium">
                  {result.summary}
                </p>
              </div>

              {result.critical_safety_script && (
                <div className="rounded-xl bg-[#FDF2F2] border border-[#EBC6C6] p-3 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2 text-xs sm:text-sm text-[#8C2323] font-medium flex-1 min-w-[200px]">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#A62626]" />
                    <span>{result.critical_safety_script}</span>
                  </div>
                  <button
                    type="button"
                    onClick={playCriticalClip}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#FDE8E8] text-[#8C2323] border border-[#EBC6C6] text-xs font-semibold transition-colors shrink-0"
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
        <div className="shrink-0 px-4 sm:px-8 pb-3.5 pt-3 border-t border-[#CADCE3] bg-[#FFFFFF] relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          {isMedical ? (
            <>
              <button
                type="button"
                onClick={onBack}
                className="h-10 px-4 rounded-full inline-flex items-center justify-center gap-1.5 border border-[#C9D8DE] bg-[#FFFFFF] hover:bg-[#F1F7FA] text-sm font-medium text-[#36281F] hover:-translate-y-0.5 transition-all shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Upload</span>
              </button>

              <button
                type="button"
                onClick={() => onQaOpenChange(true)}
                className="h-10 px-4 rounded-full inline-flex items-center justify-center gap-2 bg-[#EAF7ED] border border-[#089E26] text-[#089E26] hover:bg-[#DCF2E1] text-sm font-medium shadow-sm hover:-translate-y-0.5 transition-all shrink-0"
              >
                <MessageSquareText className="w-4 h-4 text-[#089E26]" />
                <span>Ask About This Report</span>
              </button>

              <button
                type="button"
                onClick={onNext}
                className="h-10 px-4 rounded-full inline-flex items-center justify-center gap-2 bg-[#089E26] hover:bg-[#067D1E] active:bg-[#056A19] text-white text-sm font-medium shadow-sm hover:-translate-y-0.5 transition-all shrink-0"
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
                className="h-10 px-6 rounded-full inline-flex items-center justify-center gap-2 bg-[#089E26] hover:bg-[#067D1E] active:bg-[#056A19] text-white text-sm font-semibold shadow-sm hover:-translate-y-0.5 transition-all"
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
        />
      )}
    </>
  );
}
