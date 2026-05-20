import React, { useState } from "react";
import { X, Sparkles, RefreshCw, Layers, Award, CheckCircle2, AlertCircle, HelpCircle } from "lucide-react";
import { Language } from "../lib/translations";

interface AddHackModalProps {
  onClose: () => void;
  onSubmit: (title: string, description: string, category: string, evaluations: any) => void;
  lang: Language;
}

export default function AddHackModal({ onClose, onSubmit, lang }: AddHackModalProps) {
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [category, setCategory] = useState<string>(lang === "RU" ? "Быт и Дом" : "Living & Household");

  const [generatingDraft, setGeneratingDraft] = useState<boolean>(false);
  const [evaluating, setEvaluating] = useState<boolean>(false);
  const [auditResult, setAuditResult] = useState<any | null>(null);

  const categories = lang === "RU" ? [
    "Быт и Дом",
    "Технологии",
    "Экология",
    "Кухня и Еда",
    "Продуктивность",
    "Дом и Сад",
    "Разное"
  ] : [
    "Living & Household",
    "Technology",
    "Ecology",
    "Kitchen & Food",
    "Productivity",
    "Home & Garden",
    "Miscellaneous"
  ];

  // AI Dynamic draft generation
  const handleAutoDraft = async () => {
    setGeneratingDraft(true);
    try {
      const res = await fetch("/api/gemini/generate-hack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: category, lang: lang })
      });
      const data = await res.json();
      setTitle(data.title || (lang === "RU" ? "Лайфхак года" : "Lifehack of the Year"));
      setDescription(data.description || "");
      if (data.category) setCategory(data.category);
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingDraft(false);
    }
  };

  // Double step submission: run Gemini multi-agent evaluations first
  const handleAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    setEvaluating(true);
    setAuditResult(null);

    try {
      const res = await fetch("/api/gemini/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, category, lang })
      });
      const evaluationResult = await res.json();
      setAuditResult(evaluationResult);
    } catch (err) {
      console.error("Auditing issue:", err);
    } finally {
      setEvaluating(false);
    }
  };

  const finalizePublish = () => {
    if (!auditResult) return;
    onSubmit(title, description, category, auditResult);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
      <div 
        className="relative w-full max-w-2xl bg-white/5 backdrop-blur-xl border border-white/20 rounded-3xl shadow-2xl overflow-hidden animate-fadeIn"
      >
        {/* Modal Title */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-white/10">
          <div className="flex items-center space-x-2">
            <Layers className="h-5 w-5 text-indigo-300" />
            <h3 className="font-display font-semibold text-white">
              {lang === "RU" ? "Размещение Лайфхака на Бирже" : "Listing Lifehack Asset on Exchange"}
            </h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer hover:bg-white/10 transition-all">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Box */}
        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {!auditResult ? (
            <form onSubmit={handleAudit} className="space-y-4">
              {/* Category picker */}
              <div>
                <label className="text-slate-400 font-mono text-[10px] uppercase block mb-1.5">
                  {lang === "RU" ? "Выбор Сектора Торговли (Категория):" : "Choose Trading Sector (Category):"}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-all ${
                        category === cat
                          ? "bg-indigo-500/20 text-indigo-300 border-indigo-500/40"
                          : "bg-white/5 border-white/10 text-slate-350 hover:text-white"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title input */}
              <div>
                <label className="text-slate-400 font-mono text-[10px] uppercase block mb-1.5">
                  {lang === "RU" ? "Название лайфхака:" : "Lifehack Asset Name:"}
                </label>
                <input
                  type="text"
                  required
                  placeholder={lang === "RU" ? "Например: Невысыхающая кисточка в пакете с воском" : "e.g. Non-drying brush in a paraffin wax pocket"}
                  className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white outline-none focus:border-indigo-500/50"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              {/* Description input */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-slate-400 font-mono text-[10px] uppercase block">
                    {lang === "RU" ? "Суть решения и шаги сборки:" : "Core solution steps & requirements:"}
                  </label>
                  <button
                    type="button"
                    onClick={handleAutoDraft}
                    disabled={generatingDraft}
                    className="flex items-center space-x-1 text-[10.5px] font-mono text-indigo-300 hover:text-indigo-200 transition-all cursor-pointer"
                  >
                    {generatingDraft ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                    )}
                    <span>
                      {generatingDraft 
                        ? (lang === "RU" ? "Синтез идеи..." : "Synthesizing...") 
                        : (lang === "RU" ? "Заполнить с помощью ИИ" : "Draft with AI Assistant")}
                    </span>
                  </button>
                </div>
                <textarea
                  required
                  rows={4}
                  placeholder={lang === "RU" ? "Опишите, какую проблему решает идея, какие компоненты нужны..." : "Describe the exact daily issue this solves, list components needed, and outline actions required..."}
                  className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-xs text-stone-100 outline-none focus:border-indigo-500/50 resize-none"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-white/10 flex justify-between items-center">
                <p className="text-[10px] text-slate-500 flex items-center max-w-xs leading-normal">
                  <AlertCircle className="w-4 h-4 text-slate-500 mr-1.5 shrink-0" />
                  {lang === "RU" 
                    ? "Эксперты проведут аудит предложения и определят стартовую капитализацию актива." 
                    : "Panelist agents will critique the design and register initial stock capitalization index."}
                </p>

                <div className="flex space-x-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-xs text-slate-300 hover:text-white rounded-lg cursor-pointer transition-all"
                  >
                    {lang === "RU" ? "Отмена" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={evaluating || !title.trim() || !description.trim()}
                    className={`px-5 py-2.5 rounded-lg font-bold text-xs flex items-center space-x-1.5 transition-all ${
                      evaluating || !title.trim() || !description.trim()
                        ? "bg-white/5 border border-white/5 text-slate-500 cursor-not-allowed opacity-50"
                        : "bg-indigo-500 hover:bg-indigo-400 text-white hover:brightness-110 active:scale-95 cursor-pointer shadow-md"
                    }`}
                  >
                    {evaluating ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>{lang === "RU" ? "ОЦЕНКА АКТИВА..." : "EVALUATING ASSET..."}</span>
                      </>
                    ) : (
                      <>
                        <span>{lang === "RU" ? "ОТПРАВИТЬ НА АУДИТ" : "SUBMIT FOR AUDIT"}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            /* Audit results screen */
            <div className="space-y-5 animate-fadeIn">
              <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                <span className="text-[9px] font-mono uppercase text-indigo-300 tracking-wider font-bold">
                  {lang === "RU" ? "Заключение ИИ-Коллегии" : "Consensus of AI Board"}
                </span>
                <p className="text-xs text-slate-300 font-sans leading-relaxed mt-1">
                  {auditResult.summary}
                </p>
                <div className="mt-2 text-[10.5px] font-mono text-amber-300">
                  📈 {lang === "RU" ? "Рекомендованный стартовый тариф:" : "Recommended baseline stock rate:"} <strong className="text-white text-xs">{auditResult.market_ticker} IQC</strong> {lang === "RU" ? "за долю в патенте" : "per share"}
                </div>
              </div>

              {/* Core ratings list */}
              <div>
                <h4 className="text-slate-400 font-mono text-[10px] uppercase block mb-3">
                  {lang === "RU" ? "Оценки специализированных агентов:" : "Specific Agent Appraisals:"}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* Tech Wizard Rating */}
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs font-semibold text-white">🤖 {lang === "RU" ? "БытТек" : "TechWizard"}</span>
                      <span className="font-mono text-xs font-bold text-blue-300 bg-blue-500/20 px-1.5 py-0.5 rounded border border-blue-500/30">
                        {auditResult.tech_wizard.score}/100
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-normal mb-2">{auditResult.tech_wizard.critique}</p>
                    <div className="text-[10px] space-y-0.5">
                      <div className="text-emerald-400 font-mono"><strong className="text-[9px] uppercase text-emerald-600">{lang === "RU" ? "Плюс:" : "Pro:"}</strong> {auditResult.tech_wizard.pro}</div>
                      <div className="text-rose-450 font-mono"><strong className="text-[9px] uppercase text-rose-600">{lang === "RU" ? "Минус:" : "Con:"}</strong> {auditResult.tech_wizard.con}</div>
                    </div>
                  </div>

                  {/* Eco Optimist Rating */}
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs font-semibold text-white">🌿 {lang === "RU" ? "ЭкоСбережение" : "EcoOptimizer"}</span>
                      <span className="font-mono text-xs font-bold text-emerald-300 bg-emerald-500/20 px-1.5 py-0.5 rounded border border-emerald-500/30">
                        {auditResult.eco_optimist.score}/100
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-normal mb-2">{auditResult.eco_optimist.critique}</p>
                    <div className="text-[10px] space-y-0.5">
                      <div className="text-emerald-400 font-mono"><strong className="text-[9px] uppercase text-emerald-600">{lang === "RU" ? "Плюс:" : "Pro:"}</strong> {auditResult.eco_optimist.pro}</div>
                      <div className="text-rose-455 font-mono"><strong className="text-[9px] uppercase text-rose-600">{lang === "RU" ? "Минус:" : "Con:"}</strong> {auditResult.eco_optimist.con}</div>
                    </div>
                  </div>

                  {/* Budget Master Rating */}
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs font-semibold text-white">💰 {lang === "RU" ? "БюджетОптима" : "BudgetMaster"}</span>
                      <span className="font-mono text-xs font-bold text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded border border-amber-500/30">
                        {auditResult.budget_master.score}/100
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-normal mb-2">{auditResult.budget_master.critique}</p>
                    <div className="text-[10px] space-y-0.5">
                      <div className="text-emerald-400 font-mono"><strong className="text-[9px] uppercase text-emerald-600">{lang === "RU" ? "Плюс:" : "Pro:"}</strong> {auditResult.budget_master.pro}</div>
                      <div className="text-rose-455 font-mono"><strong className="text-[9px] uppercase text-rose-600">{lang === "RU" ? "Минус:" : "Con:"}</strong> {auditResult.budget_master.con}</div>
                    </div>
                  </div>

                  {/* Time Saver Rating */}
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs font-semibold text-white">⚡ {lang === "RU" ? "ТаймХакер" : "TimeSaver"}</span>
                      <span className="font-mono text-xs font-bold text-violet-300 bg-violet-500/20 px-1.5 py-0.5 rounded border border-violet-500/30">
                        {auditResult.time_saver.score}/100
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-normal mb-2">{auditResult.time_saver.critique}</p>
                    <div className="text-[10px] space-y-0.5">
                      <div className="text-emerald-400 font-mono"><strong className="text-[9px] uppercase text-emerald-600">{lang === "RU" ? "Плюс:" : "Pro:"}</strong> {auditResult.time_saver.pro}</div>
                      <div className="text-rose-455 font-mono"><strong className="text-[9px] uppercase text-rose-600">{lang === "RU" ? "Минус:" : "Con:"}</strong> {auditResult.time_saver.con}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Save publish trigger */}
              <div className="pt-4 border-t border-white/10 flex justify-end space-x-3">
                <button
                  onClick={() => setAuditResult(null)}
                  className="px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-xs text-slate-300 hover:text-white rounded-lg cursor-pointer transition-all"
                >
                  {lang === "RU" ? "Переделать описание" : "Refine parameters"}
                </button>
                <button
                  onClick={finalizePublish}
                  className="px-5 py-2 bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs rounded-xl active:scale-95 transition-all flex items-center space-x-1 cursor-pointer shadow-lg shadow-indigo-500/20 animate-pulse"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{lang === "RU" ? "РАЗМЕСТИТЬ НА БИРЖЕ" : "CONFIRM & LIST ON THE EXCHANGE"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
