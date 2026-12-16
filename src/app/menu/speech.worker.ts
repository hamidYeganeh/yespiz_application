import { env, pipeline } from "@huggingface/transformers";

// Only used when the browser has no working speech service. Audio stays in the worker.
env.allowLocalModels = false;
if (env.backends.onnx.wasm) env.backends.onnx.wasm.numThreads = 1;

self.onmessage = async ({ data }: MessageEvent<{ samples: Float32Array; language: string }>) => {
  try {
    const transcribe = await pipeline("automatic-speech-recognition", "Xenova/whisper-tiny", { dtype: "q8" });
    const output = await transcribe(data.samples, {
      language: data.language.startsWith("de") ? "german" : "english",
      task: "transcribe",
      max_new_tokens: 48,
    });
    const result = Array.isArray(output) ? output[0] : output;
    self.postMessage({ text: result.text.trim() });
  } catch {
    self.postMessage({ error: true });
  }
};
