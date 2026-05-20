import { mockBrainstorm, mockEvaluate, mockGenerateHack, mockParseVoiceDraft } from "./geminiMocks";
import { isLocalLlmReady, localLlmGenerate, loadLocalLlm } from "./localLlm";

export type AiProviderMode = "demo" | "gemini" | "local";

const PROVIDER_KEY = "lifex_ai_provider";
const GEMINI_KEY = "lifex_gemini_api_key";

export function getAiProvider(): AiProviderMode {
  try {
    const v = localStorage.getItem(PROVIDER_KEY);
    if (v === "gemini" || v === "local" || v === "demo") return v;
  } catch {}
  return "demo";
}

export function setAiProvider(mode: AiProviderMode): void {
  localStorage.setItem(PROVIDER_KEY, mode);
}

export function getGeminiApiKey(): string | null {
  try {
    const k = localStorage.getItem(GEMINI_KEY)?.trim();
    return k || null;
  } catch {
    return null;
  }
}

export function setGeminiApiKey(key: string): void {
  const trimmed = key.trim();
  if (trimmed) localStorage.setItem(GEMINI_KEY, trimmed);
  else localStorage.removeItem(GEMINI_KEY);
}

/** For embeddings: cloud key only */
export function getCloudApiKeyForEmbeddings(): string | null {
  return getGeminiApiKey();
}

function parseJson<T>(text: string, fallback: T): T {
  try {
    const cleaned = text.replace(/```json\n?|\n?```/g, "").trim();
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

async function geminiGenerate(prompt: string, apiKey: string): Promise<string> {
  const models = ["gemini-2.5-flash", "gemini-1.5-flash"];
  let lastErr = "";
  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });
    if (res.ok) {
      const data = await res.json();
      return data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    }
    lastErr = await res.text();
  }
  throw new Error(lastErr || "Gemini request failed");
}

async function generateText(prompt: string): Promise<string> {
  const mode = getAiProvider();

  if (mode === "local") {
    if (!isLocalLlmReady()) {
      await loadLocalLlm();
    }
    return localLlmGenerate(prompt);
  }

  if (mode === "gemini") {
    const key = getGeminiApiKey();
    if (!key) throw new Error("Укажите ключ Gemini в настройках");
    return geminiGenerate(prompt, key);
  }

  throw new Error("demo");
}

export async function aiEvaluate(title: string, description: string, category: string) {
  const fallback = mockEvaluate(title, description);
  const prompt = `Оцените бытовой лайфхак. Ответьте ТОЛЬКО JSON на русском.
title: ${title}
description: ${description}
category: ${category}
JSON keys: tech_wizard, eco_optimist, budget_master, time_saver (score 0-100, critique, pro, con each), summary, market_ticker (string like "72.50")`;

  try {
    const text = await generateText(prompt);
    return parseJson(text, fallback);
  } catch {
    return fallback;
  }
}

export async function aiBrainstorm(
  title: string,
  description: string,
  userPrompt: string,
  chosenAgents?: string[]
) {
  const fallback = mockBrainstorm(title, description, userPrompt);
  const agents = chosenAgents?.length ? chosenAgents.join(", ") : "БытТек, ЭкоСбережение, БюджетОптима, ТаймХакер";
  const prompt = `Агенты (${agents}) улучшают лайфхак. Запрос: ${userPrompt}
title: ${title}
description: ${description}
JSON: dialogue[{agent,text}], upgradedTitle, upgradedDescription, innovationScore (80-100), newValue (110-220). Russian text.`;

  try {
    const text = await generateText(prompt);
    return parseJson(text, fallback);
  } catch {
    return fallback;
  }
}

export async function aiGenerateHack(keyword?: string) {
  const fallback = mockGenerateHack(keyword);
  const prompt = `Придумайте один бытовой лайфхак на русском${keyword ? ` про «${keyword}»` : ""}. JSON only: title, description, category.`;

  try {
    const text = await generateText(prompt);
    return parseJson(text, fallback);
  } catch {
    return fallback;
  }
}

export async function aiParseVoiceDraft(transcript: string, lang: string) {
  const fallback = mockParseVoiceDraft(transcript);
  const prompt = `Из текста (${lang}) извлеките лайфхак. JSON: title, description, category, evaluations (tech_wizard, eco_optimist, budget_master, time_saver with score/critique/pro/con, summary, market_ticker).
text: ${transcript}`;

  try {
    const text = await generateText(prompt);
    return parseJson(text, fallback);
  } catch {
    return fallback;
  }
}

// Legacy exports for localApiRouter
export const geminiEvaluate = aiEvaluate;
export const geminiBrainstorm = aiBrainstorm;
export const geminiGenerateHack = aiGenerateHack;
export const geminiParseVoiceDraft = aiParseVoiceDraft;
