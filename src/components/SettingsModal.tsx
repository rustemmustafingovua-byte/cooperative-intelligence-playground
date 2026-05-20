import React, { useEffect, useState } from "react";
import {
  X,
  Settings,
  Key,
  Cpu,
  Sparkles,
  Download,
  Trash2,
} from "lucide-react";
import { Language, TRANSLATIONS } from "../lib/translations";
import {
  getAiProvider,
  setAiProvider,
  getGeminiApiKey,
  setGeminiApiKey,
  type AiProviderMode,
} from "../lib/aiProvider";
import {
  isWebGpuAvailable,
  isLocalLlmReady,
  loadLocalLlm,
  unloadLocalLlm,
  onLocalLlmProgress,
  LOCAL_LLM_MODEL,
  type LocalLlmProgress,
} from "../lib/localLlm";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
}

export default function SettingsModal({
  isOpen,
  onClose,
  lang,
}: SettingsModalProps) {
  const t = TRANSLATIONS[lang];
  const [provider, setProvider] = useState<AiProviderMode>(() =>
    getAiProvider(),
  );
  const [geminiKey, setGeminiKey] = useState(() => getGeminiApiKey() || "");
  const [saved, setSaved] = useState(false);
  const [llmProgress, setLlmProgress] = useState<LocalLlmProgress | null>(null);
  const [llmReady, setLlmReady] = useState(isLocalLlmReady());
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setProvider(getAiProvider());
    setGeminiKey(getGeminiApiKey() || "");
    setLlmReady(isLocalLlmReady());
    return onLocalLlmProgress(setLlmProgress);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    setAiProvider(provider);
    setGeminiApiKey(geminiKey);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleLoadModel = async () => {
    setLoadError(null);
    try {
      await loadLocalLlm();
      setLlmReady(true);
      setProvider("local");
      setAiProvider("local");
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleUnloadModel = async () => {
    await unloadLocalLlm();
    setLlmReady(false);
    setLlmProgress(null);
  };

  const webgpu = isWebGpuAvailable();

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-white/10 sticky top-0 bg-slate-900 z-10">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-semibold text-white">
              {t.settingsTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-xs text-slate-400 leading-relaxed">
            {t.settingsAutonomousDesc}
          </p>

          <div className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-3">
            <p className="text-sm font-medium text-white">
              {t.settingsAiProvider}
            </p>

            {(["demo", "local", "gemini"] as AiProviderMode[]).map((mode) => (
              <label
                key={mode}
                className={`flex items-start gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                  provider === mode
                    ? "border-indigo-500/50 bg-indigo-500/10"
                    : "border-white/5 hover:border-white/15"
                }`}
              >
                <input
                  type="radio"
                  name="ai-provider"
                  checked={provider === mode}
                  onChange={() => setProvider(mode)}
                  className="mt-1"
                />
                <div>
                  <span className="text-xs font-bold text-slate-200 block">
                    {mode === "demo" && t.providerDemo}
                    {mode === "local" && t.providerLocal}
                    {mode === "gemini" && t.providerGemini}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    {mode === "demo" && t.providerDemoHint}
                    {mode === "local" && t.providerLocalHint}
                    {mode === "gemini" && t.providerGeminiHint}
                  </span>
                </div>
              </label>
            ))}
          </div>

          {provider === "local" && (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 space-y-3">
              <div className="flex items-center gap-2 text-sm text-emerald-300 font-medium">
                <Cpu className="w-4 h-4" />
                {t.localLlmTitle}
              </div>
              <p className="text-[10px] text-slate-400 font-mono">
                {LOCAL_LLM_MODEL}
              </p>
              {!webgpu && (
                <p className="text-xs text-rose-300">{t.localLlmNoWebGpu}</p>
              )}
              {llmProgress?.loading && (
                <div className="space-y-1">
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all"
                      style={{
                        width: `${Math.round((llmProgress.progress || 0) * 100)}%`,
                      }}
                    />
                  </div>
                  <p className="text-[9px] text-slate-500 font-mono truncate">
                    {llmProgress.text}
                  </p>
                </div>
              )}
              {loadError && (
                <p className="text-xs text-rose-400">{loadError}</p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!webgpu || llmProgress?.loading}
                  onClick={handleLoadModel}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {llmReady ? t.localLlmReload : t.localLlmDownload}
                </button>
                {llmReady && (
                  <button
                    type="button"
                    onClick={handleUnloadModel}
                    className="px-3 py-2 rounded-lg border border-white/10 text-slate-400 hover:text-white cursor-pointer"
                    title={t.localLlmUnload}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-500">
                {t.localLlmCacheHint}
              </p>
            </div>
          )}

          {provider === "gemini" && (
            <div className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-2">
              <div className="flex items-center gap-2 text-sm text-indigo-300 font-medium">
                <Key className="w-4 h-4" />
                {t.settingsGeminiKey}
              </div>
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder={t.settingsGeminiPlaceholder}
                className="w-full bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
          )}

          {provider === "demo" && (
            <div className="flex items-center gap-2 text-xs text-amber-200/80 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2.5">
              <Sparkles className="w-4 h-4 shrink-0" />
              {t.providerDemoActive}
            </div>
          )}

          <button
            type="button"
            onClick={handleSave}
            className="w-full py-2.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-semibold cursor-pointer"
          >
            {saved ? t.settingsSaved : t.settingsSave}
          </button>
        </div>
      </div>
    </div>
  );
}
