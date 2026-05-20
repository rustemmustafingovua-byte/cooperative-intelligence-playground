import type { InitProgressReport, MLCEngine } from "@mlc-ai/web-llm";

export const LOCAL_LLM_MODEL = "Llama-3.2-1B-Instruct-q4f16_1-MLC";

export type LocalLlmProgress = {
  text: string;
  progress: number;
  loading: boolean;
};

type ProgressListener = (p: LocalLlmProgress) => void;
const listeners = new Set<ProgressListener>();

let engine: MLCEngine | null = null;
let loadPromise: Promise<MLCEngine> | null = null;

export function onLocalLlmProgress(fn: ProgressListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit(p: LocalLlmProgress) {
  listeners.forEach((fn) => fn(p));
}

export function isWebGpuAvailable(): boolean {
  return typeof navigator !== "undefined" && "gpu" in navigator;
}

export function isLocalLlmReady(): boolean {
  return engine !== null;
}

export async function loadLocalLlm(): Promise<MLCEngine> {
  if (engine) return engine;
  if (loadPromise) return loadPromise;

  if (!isWebGpuAvailable()) {
    throw new Error("WebGPU недоступен в этом браузере. Используйте Chrome/Edge 113+.");
  }

  loadPromise = (async () => {
    emit({ text: "Загрузка WebLLM...", progress: 0, loading: true });
    const { CreateMLCEngine } = await import("@mlc-ai/web-llm");
    const inst = await CreateMLCEngine(LOCAL_LLM_MODEL, {
      initProgressCallback: (report: InitProgressReport) => {
        emit({
          text: report.text,
          progress: report.progress,
          loading: true,
        });
      },
    });
    engine = inst;
    emit({ text: "Модель готова", progress: 1, loading: false });
    return inst;
  })();

  try {
    return await loadPromise;
  } catch (e) {
    loadPromise = null;
    engine = null;
    emit({ text: "Ошибка загрузки", progress: 0, loading: false });
    throw e;
  }
}

export async function unloadLocalLlm(): Promise<void> {
  if (engine) {
    try {
      await engine.unload();
    } catch {}
  }
  engine = null;
  loadPromise = null;
  emit({ text: "Модель выгружена", progress: 0, loading: false });
}

export async function localLlmGenerate(prompt: string, maxTokens = 900): Promise<string> {
  const eng = engine ?? (await loadLocalLlm());
  const reply = await eng.chat.completions.create({
    messages: [
      {
        role: "system",
        content:
          "You are a helpful assistant. Reply ONLY with valid JSON, no markdown fences, no extra text.",
      },
      { role: "user", content: prompt },
    ],
    temperature: 0.6,
    max_tokens: maxTokens,
  });
  return reply.choices[0]?.message?.content?.trim() || "";
}
