import React, { useRef, useState } from "react";
import GopuramHeader, { LANGUAGES } from "./components/GopuramHeader";
import WizardProgressBar from "./components/WizardProgressBar";
import UploadMandapa from "./components/UploadMandapa";
import AudioExplanationCard from "./components/AudioExplanationCard";
import ParametersStep from "./components/ParametersStep";
import SafetyStep from "./components/SafetyStep";
import BetaTesterLab from "./components/BetaTesterLab";
import FloatingChatBot from "./components/FloatingChatBot";
import SettingsModal from "./components/SettingsModal";
import ToastNotification from "./components/ToastNotification";
import { CulturalLotusLoader, TempleCard } from "./components/TempleMotifs";
import { getSarvamHeaders, getSavedSarvamKey } from "./utils/apiKey";

export default function App() {
  const [language, setLanguage] = useState("hi-IN");
  const [voicePreset, setVoicePreset] = useState("warm_doctor");
  const [doctorGender, setDoctorGender] = useState("male");
  const [isVoiceSwitching, setIsVoiceSwitching] = useState(false);

  // Ecosystem Telemetry States
  const [sttMs, setSttMs] = useState(null);
  const [dictateMs, setDictateMs] = useState(null);
  const [translateMs, setTranslateMs] = useState(null);
  const [dubStatus, setDubStatus] = useState(null);
  const [voiceAgentStatus, setVoiceAgentStatus] = useState(null);
  const [coworkExported, setCoworkExported] = useState(false);
  const [docTranslateStatus, setDocTranslateStatus] = useState(null);

  const [uploadedFile, setUploadedFile] = useState(null);
  const [activeTab, setActiveTab] = useState("patient");
  const [currentStep, setCurrentStep] = useState(1);
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionLabel, setTransitionLabel] = useState("");
  const [loadingStage, setLoadingStage] = useState(0);
  const [toast, setToast] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [qaOpen, setQaOpen] = useState(false);
  const [hasCustomKey, setHasCustomKey] = useState(() => Boolean(getSavedSarvamKey()));
  const stageTimerRef = useRef(null);

  const isLocked = isLoading || isTransitioning;

  const langName =
    LANGUAGES.find((l) => l.code === language)?.label.split(" ")[0] ||
    "Selected Language";

  const uploadStages = [
    { key: "doc", label: "Reading Report", detail: "Sarvam Document AI + Prism" },
    { key: "llm", label: `Simplifying in ${langName}`, detail: "Sarvam 105B + Embeddings" },
    { key: "tts", label: "Preparing Doctor's Voice", detail: "Bulbul v4 Pro" },
  ];

  const handleGoHome = () => {
    if (isLocked) return;
    setActiveTab("patient");
    setCurrentStep(1);
    setSettingsOpen(false);
    setChatOpen(false);
    setQaOpen(false);
    setToast(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const runAnalysis = async (formData, targetStepAfter = 2) => {
    setToast(null);
    setIsLoading(true);
    setLoadingStage(0);

    if (stageTimerRef.current) clearInterval(stageTimerRef.current);
    stageTimerRef.current = setInterval(() => {
      setLoadingStage((prev) => (prev < 2 ? prev + 1 : prev));
    }, 900);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: getSarvamHeaders(),
        body: formData,
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.detail || `Server error (${res.status})`);
      }
      const data = await res.json();
      setResult(data);
      setCurrentStep(targetStepAfter);
    } catch (err) {
      setToast({
        type: "error",
        message: err.message || "Could not analyze the document. Please try again.",
      });
    } finally {
      if (stageTimerRef.current) clearInterval(stageTimerRef.current);
      setIsLoading(false);
      setLoadingStage(0);
      setTransitionLabel("");
    }
  };

  const handleAnalyzeFile = (file) => {
    setResult(null);
    setUploadedFile(file);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("language", language);
    fd.append("voice_preset", voicePreset);
    fd.append("doctor_gender", doctorGender);
    runAnalysis(fd, 2);
  };

  const handleDoctorGenderChange = async (newGender) => {
    if (newGender === doctorGender || isVoiceSwitching) return;
    setDoctorGender(newGender);
    if (!result?.full_narration_script) return;

    setIsVoiceSwitching(true);
    try {
      const mainRes = await fetch("/api/tts/replay", {
        method: "POST",
        headers: getSarvamHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          text: result.full_narration_script,
          language,
          voice_preset: voicePreset,
          doctor_gender: newGender,
        }),
      });
      if (!mainRes.ok) {
        const err = await mainRes.json().catch(() => ({}));
        throw new Error(err.detail || "Could not switch doctor voice.");
      }
      const mainData = await mainRes.json();

      let critB64 = result.critical_audio_base64;
      if (result.critical_safety_script) {
        const critRes = await fetch("/api/tts/replay", {
          method: "POST",
          headers: getSarvamHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            text: result.critical_safety_script,
            language,
            voice_preset: voicePreset,
            doctor_gender: newGender,
          }),
        });
        if (critRes.ok) {
          const critData = await critRes.json();
          critB64 = critData.audio_base64;
        }
      }

      setResult((prev) =>
        prev
          ? {
              ...prev,
              audio_base64: mainData.audio_base64,
              critical_audio_base64: critB64,
            }
          : prev
      );
    } catch (err) {
      setToast({
        type: "error",
        message: err.message || "Could not switch doctor voice.",
      });
    } finally {
      setIsVoiceSwitching(false);
    }
  };

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    if (result?.raw_extracted_text && currentStep >= 2) {
      const targetName =
        LANGUAGES.find((l) => l.code === newLang)?.label.split(" ")[0] || newLang;
      setTransitionLabel(`Translating & synthesizing in ${targetName}…`);
      const fd = new FormData();
      fd.append("raw_text_override", result.raw_extracted_text);
      fd.append("language", newLang);
      fd.append("voice_preset", voicePreset);
      fd.append("doctor_gender", doctorGender);
      runAnalysis(fd, currentStep);
    }
  };

  const transitionToStep = (nextStep, label) => {
    setTransitionLabel(label);
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentStep(nextStep);
      setIsTransitioning(false);
      setTransitionLabel("");
    }, 380);
  };

  const handleRestart = () => {
    setResult(null);
    setUploadedFile(null);
    setToast(null);
    setCurrentStep(1);
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col relative bg-transparent">
      <div
        className={`flex-1 min-h-0 flex flex-col ${
          isLocked ? "pointer-events-none select-none" : ""
        }`}
        aria-hidden={isLocked}
      >
        <GopuramHeader
          language={language}
          onLanguageChange={handleLanguageChange}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onGoHome={handleGoHome}
          hasResult={Boolean(result)}
          hasCustomKey={hasCustomKey}
          onOpenSettings={() => setSettingsOpen(true)}
          isLocked={isLocked}
        />

        <main className="flex-1 min-h-0 max-w-6xl w-full mx-auto px-3 sm:px-6 py-2.5 flex flex-col justify-center gap-2.5 bg-transparent">
          {activeTab === "patient" ? (
            <>
              <div className="no-print shrink-0">
                <WizardProgressBar
                  currentStep={currentStep}
                  reportType={result?.report_type}
                  isMedicalDocument={result ? result.is_medical_document !== false : true}
                  onStepClick={(step) => {
                    if (step < currentStep && !isLocked) {
                      setCurrentStep(step);
                    }
                  }}
                />
              </div>

              <div
                className={`flex-1 min-h-0 flex flex-col ${
                  currentStep === 1
                    ? "justify-center"
                    : "justify-start overflow-y-auto temple-scroll pr-0.5"
                }`}
              >
                {currentStep === 1 ? (
                  <UploadMandapa
                    voicePreset={voicePreset}
                    onVoicePresetChange={setVoicePreset}
                    onAnalyzeFile={handleAnalyzeFile}
                  />
                ) : currentStep === 2 && result ? (
                  <AudioExplanationCard
                    result={result}
                    uploadedFile={uploadedFile}
                    language={language}
                    doctorGender={doctorGender}
                    onDoctorGenderChange={handleDoctorGenderChange}
                    isVoiceSwitching={isVoiceSwitching}
                    onSttLatency={setSttMs}
                    onDictateLatency={setDictateMs}
                    onTranslateLatency={setTranslateMs}
                    onDubStatusChange={(status, detail) => setDubStatus({ status, detail })}
                    onDocTranslateStatus={(status, detail) => setDocTranslateStatus(`${status}:${detail}`)}
                    onToast={setToast}
                    qaOpen={qaOpen}
                    onQaOpenChange={setQaOpen}
                    onBack={() => setCurrentStep(1)}
                    onNext={() =>
                      transitionToStep(
                        3,
                        result.report_type === "prescription"
                          ? "Loading Medicine Schedule…"
                          : "Loading Lab Parameters…"
                      )
                    }
                  />
                ) : currentStep === 3 && result ? (
                  <ParametersStep
                    result={result}
                    onBack={() => setCurrentStep(2)}
                    onNext={() =>
                      transitionToStep(4, "Preparing Safety & Doctor Visit Checklist…")
                    }
                  />
                ) : currentStep === 4 && result ? (
                  <SafetyStep
                    result={result}
                    language={language}
                    onToast={setToast}
                    onDictateLatency={setDictateMs}
                    onVoiceAgentStatus={(status, detail) => setVoiceAgentStatus({ status, detail })}
                    onCoworkExported={() => setCoworkExported(true)}
                    onOpenSettings={() => setSettingsOpen(true)}
                    onBack={() => setCurrentStep(3)}
                    onRestart={handleRestart}
                  />
                ) : null}
              </div>
            </>
          ) : (
            <div className="no-print flex-1 min-h-0 overflow-y-auto temple-scroll pr-1">
              <BetaTesterLab
                result={result}
                language={language}
                voicePreset={voicePreset}
                sttMs={sttMs}
                dictateMs={dictateMs}
                translateMs={translateMs}
              />
            </div>
          )}
        </main>

        <footer className="no-print shrink-0 border-t border-[var(--sv-border)] bg-[var(--sv-surface-glass)] backdrop-blur-md py-2 px-4 text-center">
          <p className="max-w-5xl mx-auto text-[11px] text-[var(--sv-text-muted)] sm:truncate">
            <strong className="text-[var(--sv-text-primary)]">Medical Disclaimer:</strong> SwasthyaVaani is an educational explainer powered by Sarvam AI and is not a substitute for professional medical advice. Always consult a qualified physician.
          </p>
        </footer>
      </div>

      <ToastNotification toast={toast} onDismiss={() => setToast(null)} />

      <FloatingChatBot
        language={language}
        doctorGender={doctorGender}
        onSttLatency={setSttMs}
        onToast={setToast}
        open={chatOpen}
        onOpenChange={setChatOpen}
        disabled={isLocked}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onKeyUpdated={(hasKey) => {
          setHasCustomKey(hasKey);
          setToast({
            type: "success",
            message: hasKey
              ? "Your Sarvam settings have been saved locally in this browser."
              : "Custom Sarvam API key cleared.",
          });
        }}
      />

      {isLocked && (
        <div
          className="fixed inset-0 z-50 bg-[var(--sv-overlay-bg)] backdrop-blur-[3px] flex items-center justify-center p-4"
          role="status"
          aria-live="polite"
        >
          <TempleCard pillars className="max-w-xl w-full overflow-hidden shadow-2xl">
            <CulturalLotusLoader
              title={
                transitionLabel ||
                (isLoading
                  ? "Preparing Your Empathetic Explanation"
                  : "Preparing Next View…")
              }
              subtitle={
                isLoading
                  ? `Translating & synthesizing in ${langName} via Sarvam AI`
                  : "SwasthyaVaani · Sarvam AI"
              }
              stages={isLoading && !transitionLabel ? uploadStages : undefined}
              activeStage={loadingStage}
            />
          </TempleCard>
        </div>
      )}
    </div>
  );
}
