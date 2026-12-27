import { VOICE_RECORDING_SECONDS } from "./voice-limits";

// Decode the browser's recording and resample it for local Whisper inference.
export async function recordingToSamples(blob: Blob) {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const rate = 16000;
    const length = Math.max(1, Math.min(rate * VOICE_RECORDING_SECONDS, Math.floor(decoded.duration * rate)));
    const offline = new OfflineAudioContext(1, length, rate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    return (await offline.startRendering()).getChannelData(0);
  } finally {
    await context.close();
  }
}

export async function transcribeLocally(samples: Float32Array, onProgress: (message: string) => void) {
  onProgress("Loading local speech model on first use…");
  try {
    const { pipeline, env } = await import("@huggingface/transformers");
    env.allowLocalModels = false;
    if (env.backends.onnx.wasm) env.backends.onnx.wasm.numThreads = 1;
    const transcriber = await pipeline("automatic-speech-recognition", "onnx-community/whisper-tiny.en", {
      dtype: "q8", device: "wasm",
    });
    try {
      onProgress("Transcribing locally…");
      const result = await transcriber(samples, { chunk_length_s: 30, stride_length_s: 5 });
      const text = Array.isArray(result) ? result.map((part) => part.text).join(" ") : result.text;
      if (!text.trim()) throw new Error("No speech detected.");
      return text.trim();
    } finally {
      await transcriber.dispose();
    }
  } catch {
    throw new Error("Local transcription failed. Check your connection for the first model download and try again.");
  }
}
