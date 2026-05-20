import React, { useState } from "react";
import {
  MessageSquare,
  Sparkles,
  BrainCircuit,
  Play,
  ChevronRight,
  CheckCircle2,
  Award,
  Zap,
  Cpu,
  Leaf,
  Wallet,
  RefreshCw,
} from "lucide-react";
import { Lifehack } from "../types";
import { AI_AGENTS } from "../data/initialHacks";
import {
  TRANSLATIONS,
  Language,
  getHackTitle,
  getHackDesc,
} from "../lib/translations";
import ForkTreeMap from "./ForkTreeMap";

interface BrainstormRoomProps {
  lifehacks: Lifehack[];
  selectedHackId: string;
  onApplyUpgrade: (
    hackId: string,
    upgradedTitle: string,
    upgradedDescription: string,
    mutationScore: number,
    newPrice: number,
  ) => void;
  lang: Language;
}

interface Message {
  agentName: string;
  avatar: string;
  text: string;
  color: string;
}

export default function BrainstormRoom({
  lifehacks,
  selectedHackId,
  onApplyUpgrade,
  lang,
}: BrainstormRoomProps) {
  const [activeHackId, setActiveHackId] = useState<string>(selectedHackId);
  const [challenge, setChallenge] = useState<string>("");
  const [selectedAgents, setSelectedAgents] = useState<string[]>(
    AI_AGENTS.map((a) => a.id),
  );

  const [loading, setLoading] = useState<boolean>(false);
  const [dialogueMsgs, setDialogueMsgs] = useState<Message[]>([]);
  const [currentShowIndex, setCurrentShowIndex] = useState<number>(-1);
  const [upgradedOutput, setUpgradedOutput] = useState<{
    title: string;
    description: string;
    score: number;
    price: number;
  } | null>(null);

  const t = TRANSLATIONS[lang];

  const selectedHack =
    lifehacks.find((h) => h.id === activeHackId) || lifehacks[0];

  // Helper template prompts to inspire user
  const samplePrompts =
    lang === "RU"
      ? [
          "Сделать хак более долговечным и крепким",
          "Снизить стоимость реализации до нулевой",
          "Автоматизировать процесс с помощью ИТ/телефона",
          "Сделать дизайн стильным и незаметным в интерьере",
        ]
      : [
          "Make the hack more durable and robust",
          "Reduce implementation cost close to zero",
          "Automate the process utilizing mobile/IoT",
          "Sleek visual design matching any interior",
        ];

  const handleToggleAgent = (id: string) => {
    setSelectedAgents((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id],
    );
  };

  const startBrainstorm = async () => {
    if (!challenge.trim()) return;
    setLoading(true);
    setDialogueMsgs([]);
    setCurrentShowIndex(-1);
    setUpgradedOutput(null);

    const activeAgentNames = AI_AGENTS.filter((a) =>
      selectedAgents.includes(a.id),
    ).map((a) => a.name);

    try {
      const res = await fetch("/api/gemini/brainstorm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: getHackTitle(selectedHack, lang),
          description: getHackDesc(selectedHack, lang),
          userPrompt: challenge,
          chosenAgents: activeAgentNames,
          lang: lang, // Pass preferred language downstream so AI answers in matching localized language!
        }),
      });

      const data = await res.json();

      // Mapping server responses to local representation
      const messages: Message[] = data.dialogue.map((m: any) => {
        const foundAgentProfile = AI_AGENTS.find((p) => p.name === m.agent);
        return {
          agentName: m.agent,
          avatar: foundAgentProfile?.avatar || "🤖",
          text: m.text,
          color: foundAgentProfile?.color || "from-slate-600 to-slate-500",
        };
      });

      setDialogueMsgs(messages);

      // Trigger a staggering animation to render messages one by one simulating conversational thought
      let i = 0;
      setCurrentShowIndex(0);
      const timer = setInterval(() => {
        i++;
        if (i < messages.length) {
          setCurrentShowIndex(i);
        } else {
          clearInterval(timer);
          setUpgradedOutput({
            title: data.upgradedTitle,
            description: data.upgradedDescription,
            score: data.innovationScore,
            price: data.newValue,
          });
        }
      }, 1500); // 1.5 seconds delay per agent bounce
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const applyModifiedHack = () => {
    if (!upgradedOutput) return;
    onApplyUpgrade(
      selectedHack.id,
      upgradedOutput.title,
      upgradedOutput.description,
      upgradedOutput.score,
      upgradedOutput.price,
    );
    // Reset room workspace
    setChallenge("");
    setUpgradedOutput(null);
    setDialogueMsgs([]);
    setCurrentShowIndex(-1);
  };

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-3xl p-6 shadow-xl relative z-10">
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-indigo-500/10 text-indigo-300 rounded-xl border border-indigo-500/20">
            <BrainCircuit className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-lg text-white">
              {t.evolutionRoomTitle}
            </h2>
            <p className="text-xs text-slate-400">
              {lang === "RU"
                ? "Групповое проектирование и качественное обновление лайфхаков"
                : "Collaborative design and qualitative upgrading of lifehacks"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Step 1: Configuration Form */}
        <div className="lg:col-span-12 xl:col-span-5 space-y-5">
          {/* Target Hack Selection */}
          <div>
            <label className="text-slate-400 font-mono text-[10px] uppercase block mb-1.5">
              {lang === "RU"
                ? "1. Выберите актив с биржи:"
                : "1. Choose stock asset:"}
            </label>
            <select
              className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-white text-xs outline-none focus:border-indigo-500/50"
              value={activeHackId}
              onChange={(e) => {
                setActiveHackId(e.target.value);
                // Clear state when changing targets
                setUpgradedOutput(null);
                setDialogueMsgs([]);
                setCurrentShowIndex(-1);
              }}
            >
              {lifehacks.map((lh) => (
                <option key={lh.id} value={lh.id}>
                  {getHackTitle(lh, lang)} (v{lh.version}) •{" "}
                  {lh.ticker.toFixed(2)} IQC
                </option>
              ))}
            </select>
          </div>

          {/* Prompt / Challenge input */}
          <div>
            <label className="text-slate-400 font-mono text-[10px] uppercase block mb-1.5">
              {lang === "RU"
                ? "2. Вектор Модернизации:"
                : "2. Modernization objective:"}
            </label>
            <textarea
              className="w-full h-24 bg-black/30 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 outline-none focus:border-indigo-500/50 resize-none font-sans"
              placeholder={
                lang === "RU"
                  ? "Как усовершенствовать эту идею? (Например: адаптировать конструкцию, убрать потребность в ножницах)"
                  : "How to upgrade this concept? (e.g. increase lifespan, adapt to smart IoT outlets, make setup toolless)"
              }
              value={challenge}
              onChange={(e) => setChallenge(e.target.value)}
            />
            {/* Quick Suggestions */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {samplePrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => setChallenge(p)}
                  className="px-2.5 py-1 bg-white/5 border border-white/10 hover:border-white/20 select-none text-slate-350 hover:text-white rounded-lg text-[9.5px] cursor-pointer transition-all"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Enlist AI Expert Agents */}
          <div>
            <label className="text-slate-400 font-mono text-[10px] uppercase block mb-2">
              {lang === "RU"
                ? "3. Привлечь Экспертов Коллегии:"
                : "3. Recruit Expert Panelists:"}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {AI_AGENTS.map((agent) => {
                const isSelected = selectedAgents.includes(agent.id);
                const translatedAgentName = () => {
                  if (lang === "EN") {
                    if (agent.name === "БытТек") return "TechWizard";
                    if (agent.name === "ЭкоСбережение") return "EcoOptimizer";
                    if (agent.name === "БюджетОптима") return "BudgetMaster";
                    if (agent.name === "ТаймХакер") return "TimeSaver";
                  }
                  return agent.name;
                };

                return (
                  <button
                    key={agent.id}
                    onClick={() => handleToggleAgent(agent.id)}
                    className={`flex items-center justify-between p-2 rounded-xl text-left border cursor-pointer transition-all ${
                      isSelected
                        ? "bg-indigo-500/10 border-indigo-500/40 text-indigo-300"
                        : "bg-white/5 border-white/10 text-slate-400 hover:border-white/20 hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-center space-x-1.5">
                      <span className="text-sm">{agent.avatar}</span>
                      <span className="text-xs font-semibold">
                        {translatedAgentName()}
                      </span>
                    </div>
                    <div
                      className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? "border-indigo-400 bg-indigo-500/20"
                          : "border-white/10"
                      }`}
                    >
                      {isSelected && (
                        <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            disabled={
              loading || selectedAgents.length === 0 || !challenge.trim()
            }
            onClick={startBrainstorm}
            className={`w-full py-3 rounded-xl flex items-center justify-center space-x-2 font-bold text-xs transition-all ${
              loading || selectedAgents.length === 0 || !challenge.trim()
                ? "bg-white/5 border border-white/5 text-slate-500 cursor-not-allowed opacity-50"
                : "bg-indigo-500 hover:bg-indigo-400 text-white cursor-pointer active:scale-95 shadow-md animate-pulse"
            }`}
          >
            {loading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>
                  {lang === "RU" ? "ИДЕТ ШТУРМ..." : "STORMING CORE..."}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-indigo-300 animate-pulse" />
                <span>
                  {lang === "RU"
                    ? "ЗАПУСТИТЬ МОЗГОВОЙ ШТУРМ"
                    : "INITIATE BRAINSTORM"}
                </span>
              </>
            )}
          </button>
        </div>

        {/* Step 2: Live Room Output & Upgraded Asset Card */}
        <div className="lg:col-span-12 xl:col-span-7 flex flex-col justify-between bg-black/20 p-5 rounded-2xl border border-white/5 min-h-95">
          {/* Default Slate status */}
          {!loading && dialogueMsgs.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-500 my-auto">
              <BrainCircuit className="h-10 w-10 text-slate-600 mb-2 animate-pulse" />
              <p className="text-xs">{t.activeUpgradeSelect}</p>
              <p className="text-[10px] text-slate-550 max-w-xs mt-1">
                {lang === "RU"
                  ? "Отобранные ИИ-агенты развернут живую дискуссию в чате, чтобы синтезировать абсолютно новую версию выбранного лайфхака."
                  : "The selected neural specialists will formulate a live interactive debate stream to synthesized a secure progressive mutation for this asset."}
              </p>
            </div>
          )}

          {/* Loading evaluation status */}
          {loading && dialogueMsgs.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-500 my-auto">
              <RefreshCw className="h-8 w-8 text-indigo-400 mb-3 animate-spin" />
              <p className="text-xs text-indigo-300 font-mono font-medium">
                {lang === "RU"
                  ? "ЗАПРОС ОТПРАВЛЕН В КООПЕРАТИВНУЮ СЕТЬ..."
                  : "DISPATCHING PROMPT MATRIX TO GEN COORDINATOR..."}
              </p>
              <p className="text-[10px] text-slate-550 max-w-xs mt-1">
                {lang === "RU"
                  ? "Gemini направляет задачу коллегиям экспертов. Приготовьтесь читать стенограмму споров!"
                  : "Gemini is feeding parameters to respective expert nodes. Prepare for high fidelity logical consensus debates!"}
              </p>
            </div>
          )}

          {/* Live Discussions Logs */}
          {dialogueMsgs.length > 0 && (
            <div className="flex-1 space-y-3.5 mb-5 overflow-y-auto max-h-72.5 pr-2">
              <span className="text-[9.5px] font-mono tracking-wider text-slate-400 uppercase block mb-1 pb-1 border-b border-white/5">
                {lang === "RU"
                  ? "Стенограмма Дебатов Экспертов:"
                  : "Expert Panel Debate Ledger:"}
              </span>

              {dialogueMsgs.slice(0, currentShowIndex + 1).map((msg, idx) => {
                const translatedAgentName = () => {
                  if (lang === "EN") {
                    if (msg.agentName === "БытТек") return "TechWizard";
                    if (msg.agentName === "ЭкоСбережение")
                      return "EcoOptimizer";
                    if (msg.agentName === "БюджетОптима") return "BudgetMaster";
                    if (msg.agentName === "ТаймХакер") return "TimeSaver";
                  }
                  return msg.agentName;
                };

                return (
                  <div
                    key={idx}
                    className="flex space-x-2.5 items-start bg-white/5 p-3 rounded-xl border border-white/5 shadow-sm"
                  >
                    <span className="text-lg mt-0.5">{msg.avatar}</span>
                    <div className="flex-1">
                      <span className="text-slate-300 font-semibold text-[11px] block">
                        {translatedAgentName()}
                      </span>
                      <p className="text-xs text-slate-400 leading-relaxed font-sans">
                        {msg.text}
                      </p>
                    </div>
                  </div>
                );
              })}

              {currentShowIndex < dialogueMsgs.length - 1 && (
                <div className="text-left py-1 text-[10px] text-indigo-400 font-mono animate-pulse flex items-center gap-1.5">
                  <div className="h-1.5 w-1.5 bg-indigo-400 rounded-full animate-ping" />
                  {lang === "RU"
                    ? "Следующий ИИ обдумывает ответ..."
                    : "Next AI agent computes response..."}
                </div>
              )}
            </div>
          )}

          {/* Result: Upgraded Stock Version */}
          {upgradedOutput && (
            <div className="p-5 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl relative overflow-hidden transition-all duration-300 animate-fadeIn">
              <div className="absolute top-2 right-2 flex items-center space-x-1.5 bg-white/10 border border-white/10 px-2 py-0.5 rounded-full text-indigo-300">
                <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                <span className="text-[10px] font-mono leading-none font-bold">
                  Concept v{selectedHack.version + 1}
                </span>
              </div>

              <span className="text-[9px] font-mono text-indigo-300 uppercase tracking-widest block mb-1">
                {lang === "RU"
                  ? "Финальный синтезированный концепт"
                  : "FINAL SYNTHESIZED MUTATED OUTCOME"}
              </span>
              <h3 className="font-sans font-bold text-white text-sm mb-1">
                {upgradedOutput.title}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed max-h-30 overflow-y-auto pr-1 whitespace-pre-wrap">
                {upgradedOutput.description}
              </p>

              <div className="grid grid-cols-2 gap-2 mt-4 pt-3.5 border-t border-white/5 text-xs font-mono">
                <div>
                  <span className="text-slate-500 text-[10px] uppercase block">
                    {lang === "RU"
                      ? "Новый индекс инноваций"
                      : "Upgraded Innovation Score"}
                  </span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1 font-mono">
                    <Award className="w-3.5 h-3.5" /> {upgradedOutput.score}/100
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase block font-mono">
                    {lang === "RU"
                      ? "Новый курс (оценка акций)"
                      : "Re-evaluated Ticker rate"}
                  </span>
                  <span className="text-amber-400 font-bold block font-mono">
                    {upgradedOutput.price.toFixed(2)} IQC (+
                    {Math.round(
                      upgradedOutput.price - selectedHack.ticker,
                    )}{" "}
                    IQC)
                  </span>
                </div>
              </div>

              <button
                onClick={applyModifiedHack}
                className="w-full mt-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/10 transition-all flex items-center justify-center space-x-1 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{t.applyUpgradeBtn}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Genealogy interactive Fork Tree Map visual */}
      <div className="mt-8 border-t border-white/5 pt-6 animate-fadeIn">
        <ForkTreeMap
          currentHack={selectedHack}
          allHacks={lifehacks}
          onSelectHack={(id) => {
            setActiveHackId(id);
          }}
          lang={lang}
        />
      </div>
    </div>
  );
}
