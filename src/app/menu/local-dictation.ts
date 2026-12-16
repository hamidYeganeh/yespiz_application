type Callbacks = {
  onStatus: (value: "listening" | "processing" | "review" | "error" | "denied" | "unavailable") => void;
  onText: (text: string) => void;
};

// Short, single-utterance fallback for WebViews without a speech recognition service.
export function localDictation(language: string, { onStatus, onText }: Callbacks) {
  let stream: MediaStream | undefined;
  let recorder: MediaRecorder | undefined;
  let context: AudioContext | undefined;
  let worker: Worker | undefined;
  let timer: number | undefined;
  let closed = false;

  function releaseMic() {
    window.clearInterval(timer);
    stream?.getTracks().forEach(track => track.stop());
    if (context) void context.close();
    context = undefined;
  }
  function abort() {
    closed = true;
    releaseMic();
    worker?.terminate();
  }
  function finish(status: Parameters<Callbacks["onStatus"]>[0]) {
    if (closed) return;
    abort();
    onStatus(status);
  }
  function stop() {
    if (recorder?.state !== "recording") return finish("review");
    recorder.stop();
    releaseMic();
    onStatus("processing");
  }

  async function transcribe(blob: Blob) {
    if (closed) return;
    try {
      const decoder = new OfflineAudioContext(1, 1, 16000);
      const audio = await decoder.decodeAudioData(await blob.arrayBuffer());
      if (closed) return;
      const samples = audio.getChannelData(0);
      if (audio.duration < .35 || !samples.some(value => Math.abs(value) > .01)) return finish("error");
      worker = new Worker(new URL("./speech.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = ({ data }) => {
        if (closed) return;
        if (data.error) return finish("unavailable");
        if (!data.text) return finish("error");
        onText(data.text);
        finish("review");
      };
      worker.onerror = () => finish("unavailable");
      worker.postMessage({ samples, language }, [samples.buffer]);
      timer = window.setTimeout(() => finish("unavailable"), 60000);
    } catch { finish("unavailable"); }
  }

  async function record() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
      if (closed) return releaseMic();
      context = new AudioContext();
      const analyser = context.createAnalyser();
      context.createMediaStreamSource(stream).connect(analyser);
      const levels = new Float32Array(analyser.fftSize);
      recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = event => chunks.push(event.data);
      recorder.onstop = () => void transcribe(new Blob(chunks, { type: recorder?.mimeType }));
      recorder.onerror = () => finish("unavailable");
      recorder.start();
      onStatus("listening");
      const start = performance.now();
      let speech = 0;
      timer = window.setInterval(() => {
        const now = performance.now();
        analyser.getFloatTimeDomainData(levels);
        if (levels.some(value => Math.abs(value) > .035)) speech = now;
        if (now - start > 8000 || (speech && now - speech > 1100)) stop();
      }, 100);
    } catch (error) {
      finish(error instanceof DOMException && error.name === "NotAllowedError" ? "denied" : "unavailable");
    }
  }

  void record();
  return { abort, stop };
}
