import { useCallback, useEffect, useRef, useState } from "react";
import { getSarvamHeaders } from "./apiKey";
import { convertBlobToWav, encodePcmChunksToWav } from "./audioToWav";

export function useVoiceRecorder({
  endpoint = "/api/stt",
  getExtraFormData,
  onTranscript,
  onDictateResult,
  onError,
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const pcmChunksRef = useRef([]);
  const pcmSampleRateRef = useRef(48000);
  const audioCtxRef = useRef(null);
  const processorRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const timeoutRef = useRef(null);
  const streamRef = useRef(null);
  const startedAtRef = useRef(0);

  const cleanupAudio = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {}
      processorRef.current = null;
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {}
      sourceNodeRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => cleanupAudio, [cleanupAudio]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  }, []);

  const startRecording = useCallback(async () => {
    if (isRecording || isTranscribing) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      onError?.("Microphone recording is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      pcmChunksRef.current = [];
      startedAtRef.current = performance.now();

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          pcmSampleRateRef.current = ctx.sampleRate;
          const src = ctx.createMediaStreamSource(stream);
          sourceNodeRef.current = src;
          const processor = ctx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;
          processor.onaudioprocess = (ev) => {
            const channel = ev.inputBuffer.getChannelData(0);
            pcmChunksRef.current.push(new Float32Array(channel));
          };
          src.connect(processor);
          processor.connect(ctx.destination);
        } catch {}
      }

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const durationMs = performance.now() - startedAtRef.current;
        const capturedPcm = pcmChunksRef.current.slice();
        const capturedRate = pcmSampleRateRef.current;
        cleanupAudio();

        if (durationMs < 400 || (chunksRef.current.length === 0 && capturedPcm.length === 0)) {
          onError?.("Recording was too short. Please speak for at least half a second.");
          return;
        }

        const rawBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        setIsTranscribing(true);
        try {
          let wavBlob;
          try {
            wavBlob = await convertBlobToWav(rawBlob, 16000);
          } catch {
            wavBlob = await encodePcmChunksToWav(capturedPcm, capturedRate, 16000);
          }

          const wavFile = new File([wavBlob], "query.wav", { type: "audio/wav" });
          const fd = new FormData();
          fd.append("file", wavFile);
          if (getExtraFormData) {
            const extras = getExtraFormData();
            Object.entries(extras).forEach(([k, v]) => {
              if (v !== undefined && v !== null) fd.append(k, v);
            });
          }

          const res = await fetch(endpoint, {
            method: "POST",
            headers: getSarvamHeaders(),
            body: fd,
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || "Voice transcription failed.");
          }
          const data = await res.json();
          if (endpoint.includes("dictate")) {
            if (data.finished_text) {
              onDictateResult?.(data);
            } else {
              onError?.("Could not hear clearly. Please try speaking again.");
            }
          } else {
            if (data.transcript) {
              onTranscript?.(data.transcript, data.stt_ms);
            } else {
              onError?.("Could not hear clearly. Please try speaking again.");
            }
          }
        } catch (err) {
          onError?.(err.message || "Could not transcribe audio.");
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);

      timeoutRef.current = setTimeout(() => {
        stopRecording();
      }, 30000);
    } catch {
      cleanupAudio();
      onError?.("Microphone permission denied. Please allow mic access.");
    }
  }, [cleanupAudio, endpoint, getExtraFormData, isRecording, isTranscribing, onDictateResult, onError, onTranscript, stopRecording]);

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  return { isRecording, isTranscribing, toggleRecording };
}
