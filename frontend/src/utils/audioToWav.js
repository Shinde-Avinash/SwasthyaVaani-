/**
 * Encodes a Float32Array of mono PCM samples into a 16-bit signed PCM WAV Blob
 * with a standard 44-byte RIFF/WAVE header.
 */
function encodeWavFromFloat32(samples, sampleRate) {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, 1, true); // NumChannels = 1 (Mono)
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // ByteRate = SampleRate * BlockAlign
  view.setUint16(32, 2, true); // BlockAlign = NumChannels * BitsPerSample/8
  view.setUint16(34, 16, true); // BitsPerSample = 16
  writeString(36, "data");
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

/**
 * Resamples an AudioBuffer to mono at targetSampleRate using OfflineAudioContext.
 */
async function resampleToMono16k(audioBuffer, targetSampleRate = 16000) {
  const numFrames = Math.max(
    1,
    Math.ceil(audioBuffer.duration * targetSampleRate)
  );
  const offlineCtx = new OfflineAudioContext(1, numFrames, targetSampleRate);
  const source = offlineCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(offlineCtx.destination);
  source.start(0);
  const rendered = await offlineCtx.startRendering();
  return rendered.getChannelData(0);
}

/**
 * Decodes a recorded audio Blob (WebM/Opus/Ogg/MP4), downmixes to mono,
 * resamples to 16 kHz, and returns a clean `audio/wav` Blob.
 */
export async function convertBlobToWav(blob, targetSampleRate = 16000) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    throw new Error("Web Audio API is not supported in this browser.");
  }

  const arrayBuffer = await blob.arrayBuffer();
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const monoSamples = await resampleToMono16k(decoded, targetSampleRate);
    return encodeWavFromFloat32(monoSamples, targetSampleRate);
  } finally {
    await ctx.close().catch(() => {});
  }
}

/**
 * Direct-PCM fallback: converts raw Float32Array chunks captured via
 * ScriptProcessorNode into a 16 kHz mono `audio/wav` Blob.
 */
export async function encodePcmChunksToWav(
  chunks,
  sourceSampleRate,
  targetSampleRate = 16000
) {
  const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
  if (totalLength === 0) {
    throw new Error("No audio samples captured.");
  }

  const merged = new Float32Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  if (sourceSampleRate === targetSampleRate) {
    return encodeWavFromFloat32(merged, targetSampleRate);
  }

  const offlineCtx = new OfflineAudioContext(
    1,
    Math.max(1, Math.ceil((totalLength / sourceSampleRate) * targetSampleRate)),
    targetSampleRate
  );
  const audioBuf = offlineCtx.createBuffer(1, totalLength, sourceSampleRate);
  audioBuf.copyToChannel(merged, 0);
  const src = offlineCtx.createBufferSource();
  src.buffer = audioBuf;
  src.connect(offlineCtx.destination);
  src.start(0);
  const rendered = await offlineCtx.startRendering();
  return encodeWavFromFloat32(rendered.getChannelData(0), targetSampleRate);
}
