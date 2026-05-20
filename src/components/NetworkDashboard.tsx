import React, { useState } from "react";
import { 
  Cpu, Shield, Layers, Database, BarChart3, Radio, HelpCircle, 
  Coins, Scale, Award, Key, CheckCircle, Flame, Server, AlertTriangle
} from "lucide-react";
import { Language } from "../lib/translations";

interface NetworkDashboardProps {
  sparkBalance: number;
  reputation: number;
  onUpdateMetadata: (spark: number, rep: number) => void;
  lang: Language;
}

export default function NetworkDashboard({ sparkBalance, reputation, onUpdateMetadata, lang }: NetworkDashboardProps) {
  const [activeSubTab, setActiveSubTab] = useState<"architecture" | "math" | "web3" | "mining">("architecture");

  // Multi-agent & DB limit verification
  const [testTitle, setTestTitle] = useState("");
  const [testContent, setTestContent] = useState("");
  const [similarityInput, setSimilarityInput] = useState(0.78);

  // Bonding Curve & Rep inputs
  const [customShares, setCustomShares] = useState(1000);
  const [divAmount, setDivAmount] = useState(250);
  const [vSuccCount, setVSuccCount] = useState(12);
  const [vFailCount, setVFailCount] = useState(0);
  const [alphaCoef, setAlphaCoef] = useState(1.1);

  // Spark Mining & Reputation clicker simulator states
  const [isMining, setIsMining] = useState(false);
  const [miningProgress, setMiningProgress] = useState(0);
  const [miningLogs, setMiningLogs] = useState<string[]>(
    lang === "RU" ? [
      "Система готова. Оракулы оцифровки в режиме ожидания.",
      "Выберите вычислительную ноду ниже и запустите цикл валидации."
    ] : [
      "Oracles are ready. System validation framework idling.",
      "Select a processing node key below to initiate decentralized verification cycles."
    ]
  );
  const [activeNode, setActiveNode] = useState<string>("Alpha-Cluster-01");
  const [soundOn, setSoundOn] = useState(true);

  // Digital synth sound effect utility
  const playBeep = (freq: number, type: 'sine' | 'square' | 'triangle' = 'sine', duration: number = 0.1) => {
    if (!soundOn) return;
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      console.warn("Synth is blocked by browser policy:", e);
    }
  };

  const startMiningCycle = () => {
    if (isMining) return;
    setIsMining(true);
    setMiningProgress(0);
    playBeep(330, 'triangle', 0.15);

    const nodeNames = ["Alpha-Cluster-01", "Beta-Siphon-02", "Gamma-Hash-09"];
    const chosenNode = nodeNames[Math.floor(Math.random() * nodeNames.length)];
    setActiveNode(chosenNode);

    setMiningLogs(
      lang === "RU" ? [
        `[${new Date().toLocaleTimeString()}] Инициализация ноды оракулов безопасности на ${chosenNode}...`,
        `[${new Date().toLocaleTimeString()}] Запуск локального симулятора верификации...`,
      ] : [
        `[${new Date().toLocaleTimeString()}] Initializing security oracle container client under ${chosenNode}...`,
        `[${new Date().toLocaleTimeString()}] Starting local verification simulator...`,
      ]
    );

    let currentProg = 0;
    const interval = setInterval(() => {
      currentProg += 10;
      setMiningProgress(currentProg);
      playBeep(400 + currentProg * 2.5, 'sine', 0.04);

      if (currentProg === 20) {
        setMiningLogs(prev => [...prev, 
          lang === "RU" 
            ? `[${new Date().toLocaleTimeString()}] Агрегирование поданных гипотез для перекрестной пре-модерации...` 
            : `[${new Date().toLocaleTimeString()}] Querying latest user ideas for localized cross-moderation logs...`
        ]);
      } else if (currentProg === 40) {
        setMiningLogs(prev => [...prev, 
          lang === "RU" 
            ? `[${new Date().toLocaleTimeString()}] Проверка сходства (embeddings / bag-of-words)...`
            : `[${new Date().toLocaleTimeString()}] Similarity check (embeddings / bag-of-words)...`,
          lang === "RU"
            ? `[${new Date().toLocaleTimeString()}] [OK] Сходство уникальности: 24%. Угроза плагиата исключена.`
            : `[${new Date().toLocaleTimeString()}] [OK] Checked cosine similarity: 24%. No duplicates, patent unique.`
        ]);
      } else if (currentProg === 60) {
        setMiningLogs(prev => [...prev, 
          lang === "RU"
            ? `[${new Date().toLocaleTimeString()}] Пересчет параметров Bonding Curve по новой эмиссии...`
            : `[${new Date().toLocaleTimeString()}] Re-pricing quadratic Bonding Curve formulas for this state change...`
        ]);
      } else if (currentProg === 80) {
        setMiningLogs(prev => [...prev, 
          lang === "RU"
            ? `[${new Date().toLocaleTimeString()}] Сбор метаданных валидаторов и проверка криптоподписи ECDSA...`
            : `[${new Date().toLocaleTimeString()}] Verifying validator ECDSA multi-signatures via zero-knowledge client...`
        ]);
      } else if (currentProg === 100) {
        clearInterval(interval);
        setIsMining(false);
        playBeep(523.25, 'sine', 0.1); // C5
        setTimeout(() => playBeep(659.25, 'sine', 0.1), 80); // E5
        setTimeout(() => playBeep(783.99, 'sine', 0.2), 160); // G5

        setMiningLogs(prev => [...prev, 
          lang === "RU"
            ? `[${new Date().toLocaleTimeString()}] Демо-верификация завершена (без блокчейна).`
            : `[${new Date().toLocaleTimeString()}] Demo verification complete (no blockchain).`,
          lang === "RU"
            ? `[${new Date().toLocaleTimeString()}] Спецификация завершена. Вам начислено: +15 SPK, +3 REP.`
            : `[${new Date().toLocaleTimeString()}] Finalized. Credited rewards: +15 SPK, +3 REP.`
        ]);
        onUpdateMetadata(sparkBalance + 15, reputation + 3);
      }
    }, 350);
  };

  // Calculate Bonding Price: a * s^2 + b
  const bondA = 0.00005;
  const bondB = 0.1;
  const computedBondPrice = (bondA * customShares * customShares + bondB);

  // Reputation Simulator
  const beta = 0.5;
  const gamma = 5.0;
  const startingRepValue = 1.0;
  const computedReputation = Math.max(0, startingRepValue + (15.2 * alphaCoef) + (beta * vSuccCount) - (gamma * vFailCount));

  // Analyzers
  const totalWords = testContent.trim() === "" ? 0 : testContent.trim().split(/\s+/).length;
  const sizeKb = (testContent.length * 2) / 1024; // estimate byte array size in JS (UTF-16)

  // Status triggers based on similarity
  let classificationResult = "";
  let classificationColor = "text-slate-400";
  if (similarityInput >= 0.85) {
    classificationResult = lang === "RU" 
      ? "🔴 ОТКЛОНЕНО (Копипаст/Плагиат - Предел выработки > 85%)" 
      : "🔴 REJECTED (Duplicate/Plagiarism - Match weight > 85%)";
    classificationColor = "text-rose-450 font-bold";
  } else if (similarityInput >= 0.70) {
    classificationResult = lang === "RU"
      ? "🟡 ФОРК-ПРОПОЗАЛ (Рекомендуется форк оригинальной ветки: сходство 70%-85%)"
      : "🟡 FORK PROPOSAL (Recommended branch fork: match weight 70%-85%)";
    classificationColor = "text-amber-400 font-bold";
  } else {
    classificationResult = lang === "RU"
      ? "🟢 УНИКАЛЬНО (сходство < 70%)"
      : "🟢 UNIQUE (similarity < 70%)";
    classificationColor = "text-emerald-400 font-bold";
  }

  return (
    <div className="bg-white/5 border border-white/10 rounded-3xl p-6 shadow-xl relative overflow-hidden backdrop-blur-xl">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4 border-b border-white/5 pb-5">
        <div className="flex items-center space-x-3.5">
          <div className="p-2 sm:p-2.5 bg-indigo-500/10 text-indigo-300 rounded-xl border border-indigo-500/20">
            <Radio className="h-6 w-6 text-indigo-400 animate-pulse" />
          </div>
          <div className="text-left">
            <h2 className="font-display font-semibold text-lg text-white">
              {lang === "RU" ? "Технические Спецификации Сети & SLAs" : "Network Specs & Protocol SLAs"}
            </h2>
            <p className="text-xs text-slate-400">
              {lang === "RU" 
                ? "Игровые лимиты, пороги сходства текстов и настройки ИИ" 
                : "Play limits, text similarity thresholds, and AI settings"}
            </p>
          </div>
        </div>

        {/* Level Controls */}
        <div className="flex bg-black/40 p-1 rounded-xl border border-white/5">
          <button
            onClick={() => setActiveSubTab("architecture")}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
              activeSubTab === "architecture" 
                ? "bg-indigo-500 text-white shadow font-bold" 
                : "text-slate-400 hover:text-white"
            }`}
          >
            {lang === "RU" ? "Архитектура" : "Architecture"}
          </button>
          <button
            onClick={() => setActiveSubTab("math")}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
              activeSubTab === "math" 
                ? "bg-indigo-500 text-white shadow font-bold" 
                : "text-slate-400 hover:text-white"
            }`}
          >
            {lang === "RU" ? "Коэффициенты" : "Constants & Curves"}
          </button>
          <button
            onClick={() => setActiveSubTab("web3")}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
              activeSubTab === "web3" 
                ? "bg-indigo-500 text-white shadow font-bold" 
                : "text-slate-400 hover:text-white"
            }`}
          >
            {lang === "RU" ? "Симуляция" : "Simulation"}
          </button>
          <button
            onClick={() => setActiveSubTab("mining")}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer flex items-center space-x-1 ${
              activeSubTab === "mining" 
                ? "bg-indigo-500 text-white shadow font-bold" 
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-pink-400 animate-pulse" />
            <span>{lang === "RU" ? "Генератор SPK" : "Spark Generator"}</span>
          </button>
        </div>
      </div>

      {/* SUB TAB ARCHITECTURE & INFRASTRUCTURE */}
      {activeSubTab === "architecture" && (
        <div className="space-y-6 animate-fadeIn text-left">
          
          {/* Top Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
              <span className="text-slate-500 text-[9.5px] font-mono block uppercase">
                {lang === "RU" ? "Язык бэкенда" : "Backend Stack"}
              </span>
              <span className="text-sm font-bold text-white block mt-0.5">Go (Golang) v1.22+</span>
              <p className="text-[10px] text-slate-400 mt-1">
                {lang === "RU" ? "Обеспечивает gRPC, эффективный планировщик горутин." : "Facilitates high-speed gRPC routing and asynchronous routines."}
              </p>
            </div>
            <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
              <span className="text-slate-500 text-[9.5px] font-mono block uppercase">
                {lang === "RU" ? "Векторный поиск" : "Vector Database"}
              </span>
              <span className="text-sm font-bold text-indigo-300 block mt-0.5">Gemini + bag-of-words</span>
              <p className="text-[10px] text-slate-400 mt-1">
                {lang === "RU" ? "Косинусное сравнение эмбеддингов, Payload-фильтрация." : "Cosine embedding similarity index and automated payload filters."}
              </p>
            </div>
            <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
              <span className="text-slate-500 text-[9.5px] font-mono block uppercase">
                {lang === "RU" ? "Оракулы данных" : "Consensus Oracles"}
              </span>
              <span className="text-sm font-bold text-amber-300 block mt-0.5">Chainlink Functions</span>
              <p className="text-[10px] text-slate-400 mt-1">
                {lang === "RU" ? "Метрики Vn, Sf, Dc — только в локальном состоянии." : "Metrics Vn, Sf, Dc stay in local state only."}
              </p>
            </div>
            <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
              <span className="text-slate-500 text-[9.5px] font-mono block uppercase">
                {lang === "RU" ? "Панель ИИ" : "Smart AI Encoders"}
              </span>
              <span className="text-sm font-bold text-emerald-400 block mt-0.5">Python 3.11 (FastAPI)</span>
              <p className="text-[10px] text-slate-400 mt-1">
                {lang === "RU" ? "Оркестрация ИИ-агентов, Whisper и Llama Guard 2." : "Runs decentralized expert nodes, speech encoders, and safety protocols."}
              </p>
            </div>
          </div>

          {/* SLA Performance metrics */}
          <div className="bg-black/20 border border-white/5 rounded-2xl p-4 space-y-3">
            <span className="text-xs font-semibold text-white font-mono uppercase tracking-wider block">
              {lang === "RU" ? "Контрольные показатели SLA & Сетевые задержки" : "SLA Performance Benchmarks & Network Latencies"}
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5">
                <span className="text-[10.5px] font-mono text-slate-400">AI Pre-moderation SLA:</span>
                <span className="text-emerald-300 text-xs font-mono font-bold">
                  {lang === "RU" ? "< 15 секунд" : "< 15 seconds"}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5">
                <span className="text-[10.5px] font-mono text-slate-400">Database Query SLA:</span>
                <span className="text-emerald-300 text-xs font-mono font-bold">99% &lt; 50 ms</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5">
                <span className="text-[10.5px] font-mono text-slate-400">Websocket Ping:</span>
                <span className="text-indigo-300 text-xs font-mono font-bold">
                  {lang === "RU" ? "25с / таймаут 60с" : "25s / timeout 60s"}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left Box: Database Limit Rules & Live Title / Content checking */}
            <div className="lg:col-span-7 bg-white/5 rounded-2xl border border-white/5 p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  {lang === "RU" ? "Валидатор Лимитов Базы Данных" : "Database Limit Constraints Guard"}
                </h3>
                <span className="text-[9px] font-mono text-indigo-300 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-500/20">timescaledb active</span>
              </div>

              {/* Strict Inputs testing limits */}
              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-450">
                      {lang === "RU" ? "Название лайфхака (макс 150 симв.):" : "Lifehack Title (Max 150 chars):"}
                    </span>
                    <span className={`font-mono text-[10.5px] ${testTitle.length > 150 ? "text-rose-450 font-bold" : "text-slate-500"}`}>
                      {testTitle.length}/150
                    </span>
                  </div>
                  <input
                    type="text"
                    value={testTitle}
                    onChange={(e) => setTestTitle(e.target.value.slice(0, 180))}
                    placeholder={lang === "RU" ? "Например, магнит под рабочую полку для зажима отверток..." : "E.g., magnetic strip glued under wooden shelf to secure drill pieces..."}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white font-mono placeholder-slate-650 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-455">
                      {lang === "RU" ? "Описание (минимум 15 слов):" : "Detailed description (Min 15 words):"}
                    </span>
                    <span className="font-mono text-slate-500 flex gap-2">
                      <span className={totalWords < 15 ? "text-amber-400 font-bold" : "text-emerald-400"}>
                        {totalWords} {lang === "RU" ? "слов" : "words"}
                      </span>
                      <span className="text-slate-600">|</span>
                      <span>{sizeKb.toFixed(2)} / 50 {lang === "RU" ? "Кб" : "Kb"}</span>
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={testContent}
                    onChange={(e) => setTestContent(e.target.value)}
                    placeholder={lang === "RU" ? "Напишите подробный пошаговый рецепт..." : "Describe a comprehensive workflow guide..."}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white font-mono placeholder-slate-650 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="p-3 bg-black/30 rounded-xl space-y-1 text-[11px] font-mono border border-white/5 select-none">
                  <div className="flex justify-between">
                    <span className="text-slate-500">{lang === "RU" ? "Минимальный объем пройден:" : "Wordcount minimum validated:"}</span>
                    <span>
                      {totalWords >= 15 
                        ? (lang === "RU" ? "🟢 Да" : "🟢 Yes") 
                        : (lang === "RU" ? "🔴 Нет, нужно минимум 15 слов" : "🔴 No, requires 15 words minimum")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{lang === "RU" ? "Ограничение по размеру пакета:" : "Network packet payload threshold:"}</span>
                    <span>{sizeKb <= 50 ? "🟢 OK" : "🔴 Exceeded Limit"}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Box: Similarity Guardrails & Qdrant simulations */}
            <div className="lg:col-span-5 bg-white/5 rounded-2xl border border-white/5 p-5 space-y-4 text-left">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                {lang === "RU" ? "Анализатор дубликатов" : "Duplicate classifier"}
              </h3>
              
              <div className="space-y-4 text-xs">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-450">{lang === "RU" ? "Векторное сходство с каталогом:" : "Cosine similarity coefficient:"}</span>
                    <strong className="text-indigo-300 font-mono">{(similarityInput * 100).toFixed(0)}%</strong>
                  </div>
                  <input
                    type="range"
                    min="0.30"
                    max="0.98"
                    step="0.01"
                    value={similarityInput}
                    onChange={(e) => setSimilarityInput(parseFloat(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                  <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                    <span>{lang === "RU" ? "Уникально (30%)" : "Unique (30%)"}</span>
                    <span>{lang === "RU" ? "Порог форка (70%)" : "Fork (70%)"}</span>
                    <span>{lang === "RU" ? "Копипаст (85%)" : "Plagiarism (85%)"}</span>
                  </div>
                </div>

                {/* Classification output based on exact limits of section 2.1 */}
                <div className="p-4 bg-black/30 rounded-xl space-y-2 border border-white/5 font-sans">
                  <span className="text-[9px] font-mono text-slate-500 uppercase block">
                    {lang === "RU" ? "ИИ-вердикт (Gemini + embeddings):" : "AI verdict (Gemini + embeddings):"}
                  </span>
                  <div className={`text-xs ${classificationColor}`}>{classificationResult}</div>
                  
                  <p className="text-[10px] text-slate-400 leading-normal pt-1 border-t border-white/5 pr-1">
                    {lang === "RU"
                      ? "В случае совпадения в диапазоне 0.70 <= сходство < 0.85 ИИ автоматически предлагает ответвление (fork) с наследованием оценок. Выше 85% — полный блок."
                      : "If matching yields 0.70 <= score < 0.85, the model marks the entry as a branch fork proposal inheriting historical weights. Scores exceeding 85% yield strict automated listing bans."}
                  </p>
                </div>

                <div className="flex justify-between items-center bg-white/5 p-2 rounded-lg border border-white/5 font-mono text-[9.5px]">
                  <span className="text-slate-550">OpenAI text-embedding-3-large</span>
                  <strong className="text-indigo-300">Dim = 1536</strong>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* SUB TAB MATHEMATICAL COEFFICIENTS */}
      {activeSubTab === "math" && (
        <div className="space-y-6 animate-fadeIn text-left">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left box: Reputation Model Interactive Simulator */}
            <div className="lg:col-span-7 bg-white/5 border border-white/5 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-emerald-400" />
                  {lang === "RU" ? "Панель Симуляции Репутации (Rep)" : "Reputation Simulation Console (Rep)"}
                </h3>
                <span className="text-[9.5px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">active</span>
              </div>

              {/* Reputation formula description */}
              <div className="p-3 bg-black/40 rounded-xl font-mono text-[10px] text-slate-400 leading-relaxed border border-white/5">
                <span className="text-slate-500 uppercase text-[8px] block mb-1">{lang === "RU" ? "Уравнение репутационной модели:" : "Reputation function dynamics:"}</span>
                {"Rep = Sum(VI * U_i/U) * alpha_i + beta * V_succ - gamma * V_fail"}
                <div className="grid grid-cols-2 gap-2 mt-2 text-[8.5px] border-t border-white/5 pt-2">
                  <span>&beta; = 0.5 ({lang === "RU" ? "награда оракулов" : "verification bonus"})</span>
                  <span>&gamma; = 5.0 ({lang === "RU" ? "штраф фальсификации" : "falsification penalty"})</span>
                </div>
              </div>

              {/* Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-sans">
                <div className="space-y-1">
                  <span className="text-slate-450 block">{lang === "RU" ? "Успешные пруфы (V_succ):" : "Successful proofs (V_succ):"}</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={vSuccCount}
                    onChange={(e) => setVSuccCount(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5 font-mono text-white text-center focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-slate-450 block">{lang === "RU" ? "Фальсификации (V_fail):" : "Falsified proofs (V_fail):"}</span>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={vFailCount}
                    onChange={(e) => setVFailCount(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5 font-mono text-white text-center focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-slate-450 block">{lang === "RU" ? "Фокус отзывов (alpha_i):" : "Feedback weight (alpha_i):"}</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="1.5"
                    value={alphaCoef}
                    onChange={(e) => setAlphaCoef(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5 font-mono text-white text-center focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Output reputation score badge display */}
              <div className="p-4 bg-emerald-500/5 border border-emerald-500/15 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-slate-450 text-[10px] uppercase font-mono block">
                    {lang === "RU" ? "Итоговый показатель Репутации:" : "Calculated Reputation Rating:"}
                  </span>
                  <span className="text-lg font-bold text-white font-mono mt-0.5 block">★ {computedReputation.toFixed(2)}</span>
                </div>
                {vFailCount > 0 && (
                  <div className="text-right flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[10px] px-2.5 py-1.5 rounded-xl font-mono animate-pulse">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-450" />
                    <span>
                      {lang === "RU" ? "Фальсификация штрафуется 10-кратным весом!" : "Falsified claims are penalized by a heavy 10x multiplier!"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right box: 3.2 Quadratic Bonding Curve Calculator */}
            <div className="lg:col-span-5 bg-white/5 border border-white/5 rounded-2xl p-5 space-y-4">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-400" />
                {lang === "RU" ? "Калькулятор Bonding Curve (P(s))" : "Bonding Curve Dynamic Math (P(s))"}
              </h3>

              <div className="space-y-4 text-xs font-sans">
                <div className="p-3.5 bg-black/40 rounded-xl font-mono text-[9.5px] text-slate-400 border border-white/5 leading-relaxed">
                  <span className="text-slate-500 uppercase text-[8px] block mb-1">{lang === "RU" ? "Формула котировочной кривой:" : "Active price discovery slope:"}</span>
                  {"P(s) = a * s^2 + b"}
                  <div className="grid grid-cols-2 gap-2 mt-2 text-[8.5px] border-t border-white/5 pt-2">
                    <span>a = 0.00005 ({lang === "RU" ? "крутизна" : "growth slope"})</span>
                    <span>b = 0.1 IQC ({lang === "RU" ? "базовый курс" : "reserve rate"})</span>
                  </div>
                </div>

                {/* S shares emission input */}
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-450">{lang === "RU" ? "Число долей в эмиссии (s):" : "Outstanding shares in circulation (s):"}</span>
                    <strong className="text-indigo-300 font-mono">{customShares} {lang === "RU" ? "Акции" : "Shares"}</strong>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="2000"
                    step="10"
                    value={customShares}
                    onChange={(e) => setCustomShares(parseInt(e.target.value))}
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                </div>

                {/* Computed Price results matching formula exactly */}
                <div className="p-3.5 bg-indigo-500/5 border border-indigo-500/15 rounded-xl flex items-center justify-between font-mono">
                  <div>
                    <span className="text-[10px] text-slate-450 block uppercase">
                      {lang === "RU" ? `Курс за ${customShares}-ю акцию:` : `Value of share #${customShares}:`}
                    </span>
                    <strong className="text-base text-amber-400 mt-0.5 block">{computedBondPrice.toFixed(4)} IQC</strong>
                  </div>
                  <div className="text-[9.5px] text-slate-500 text-right">
                    <span>Slippage = 1.0%</span>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Core Dividend Payout Splits validation section 3.3 */}
          <div className="bg-white/5 border border-white/5 rounded-2xl p-5 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-amber-400" />
              {lang === "RU" ? "Сплит Лицензионных Отчислений (50/20/30)" : "Patent Dividend Royalty Split (50/20/30)"}
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-2">
                <span className="text-xs text-slate-450 block">
                  {lang === "RU" ? "Сумма комиссии от сделки / стоимости доступа (IQC):" : "Transaction fee / premium access value (IQC):"}
                </span>
                <div className="flex items-center space-x-2 bg-black/40 p-1.5 rounded-xl border border-white/10">
                  <input
                    type="number"
                    min="1"
                    className="flex-grow bg-transparent text-white font-mono font-bold text-sm outline-none px-2"
                    value={divAmount}
                    onChange={(e) => setDivAmount(Math.max(1, parseInt(e.target.value) || 0))}
                  />
                  <span className="font-mono text-xs text-slate-505 pr-2">IQC</span>
                </div>
                <p className="text-[10.5px] text-slate-450 leading-relaxed font-sans pr-4">
                  {lang === "RU"
                    ? "Каждый платеж токенизируется и автоматически распределяется смарт-контрактом в соотношении 50% создателю, 20% в пул первых 5 верификаторов, и 30% пропорционально держателям долей."
                    : "Every incoming payment is programmatically divided: 50% to the original author, 20% pooled for the first 5 proof verifiers, and 30% distributed proportionally among asset shareholders."}
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3 font-sans">
                <div className="p-4 bg-gradient-to-br from-emerald-500/5 to-transparent border border-emerald-500/10 rounded-2xl text-center">
                  <span className="text-emerald-300 font-mono text-[10px] block uppercase font-bold">
                    {lang === "RU" ? "Автор (50%)" : "Patent Author (50%)"}
                  </span>
                  <strong className="text-lg text-white font-mono mt-1 block">{(divAmount * 0.5).toFixed(2)} IQC</strong>
                  <span className="text-[9px] text-slate-500 font-mono mt-0.5 block">{lang === "RU" ? "Прямой перевод" : "Direct transfer"}</span>
                </div>
                <div className="p-4 bg-gradient-to-br from-indigo-500/5 to-transparent border border-indigo-500/10 rounded-2xl text-center">
                  <span className="text-indigo-300 font-mono text-[10px] block uppercase font-bold">
                    {lang === "RU" ? "Верификаторы (20%)" : "Proof Verifiers (20%)"}
                  </span>
                  <strong className="text-lg text-white font-mono mt-1 block">{(divAmount * 0.2).toFixed(2)} IQC</strong>
                  <span className="text-[9px] text-slate-500 font-mono mt-0.5 block">{lang === "RU" ? "Пул оракулов" : "Verification pool"}</span>
                </div>
                <div className="p-4 bg-gradient-to-br from-amber-500/5 to-transparent border border-amber-500/10 rounded-2xl text-center">
                  <span className="text-amber-300 font-mono text-[10px] block uppercase font-bold font-semibold">
                    {lang === "RU" ? "Акционеры (30%)" : "Shareholders (30%)"}
                  </span>
                  <strong className="text-lg text-white font-mono mt-1 block">{(divAmount * 0.3).toFixed(2)} IQC</strong>
                  <span className="text-[9px] text-slate-500 font-mono mt-0.5 block">{lang === "RU" ? "Держатели долей" : "Share distribution"}</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* SUB TAB WEB3 SMART CONTRACT CODE & LIMITS */}
      {activeSubTab === "web3" && (
        <div className="space-y-6 animate-fadeIn text-left">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* L2 Arbitrum gas table verification */}
            <div className="lg:col-span-7 bg-white/5 border border-white/5 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-pink-400" />
                  {lang === "RU" ? "Игровые «комиссии» (демо)" : "Play «fees» (demo)"}
                </h3>
                <span className="text-[9.5px] font-mono text-pink-300 bg-pink-500/10 px-1.5 py-0.5 rounded border border-pink-500/20">Paris/Shanghai ready</span>
              </div>

              {/* Table conforming to Gas limits in 5.2 */}
              <div className="border border-white/5 rounded-xl overflow-hidden text-xs">
                <div className="grid grid-cols-12 bg-black/40 p-2.5 font-mono text-slate-400 uppercase text-[9px] border-b border-white/5">
                  <span className="col-span-1 border-r border-white/5">#</span>
                  <span className="col-span-6 px-2">{lang === "RU" ? "Смарт-контракт вызов" : "Smart Contract Method Call"}</span>
                  <span className="col-span-3 text-center border-l border-white/5">{lang === "RU" ? "Лимит газа" : "Target Gas Limit"}</span>
                  <span className="col-span-2 text-right">{lang === "RU" ? "Статус" : "Status"}</span>
                </div>
                <div className="divide-y divide-white/5">
                  <div className="grid grid-cols-12 p-2.5 font-mono font-medium text-slate-300 items-center">
                    <span className="col-span-1 text-slate-550">1</span>
                    <span className="col-span-6 px-2">
                      {lang === "RU" ? "Регистрация патента (Mint ERC-1155)" : "Patent Registration (Mint ERC-1155)"}
                    </span>
                    <span className="col-span-3 text-center border-l border-r border-white/5 font-mono text-amber-300 font-bold">&lt; 85,000 Gas</span>
                    <span className="col-span-2 text-right text-emerald-400 font-bold">
                      {lang === "RU" ? "Выполнен" : "Optimal"}
                    </span>
                  </div>
                  <div className="grid grid-cols-12 p-2.5 font-mono font-medium text-slate-300 items-center">
                    <span className="col-span-1 text-slate-550">2</span>
                    <span className="col-span-6 px-2">
                      {lang === "RU" ? "Покупка акций на Bonding Curve (Buy)" : "Bonding Curve Purchase (Buy)"}
                    </span>
                    <span className="col-span-3 text-center border-l border-r border-white/5 font-mono text-amber-300 font-bold">&lt; 110,000 Gas</span>
                    <span className="col-span-2 text-right text-emerald-400 font-bold">
                      {lang === "RU" ? "Выполнен" : "Optimal"}
                    </span>
                  </div>
                  <div className="grid grid-cols-12 p-2.5 font-mono font-medium text-slate-300 items-center">
                    <span className="col-span-1 text-slate-550">3</span>
                    <span className="col-span-6 px-2">
                      {lang === "RU" ? "Снятие дивидендов (Claim)" : "Dividend Claim (Claim)"}
                    </span>
                    <span className="col-span-3 text-center border-l border-r border-white/5 font-mono text-amber-300 font-bold">&lt; 65,000 Gas</span>
                    <span className="col-span-2 text-right text-emerald-400 font-bold">
                      {lang === "RU" ? "Выполнен" : "Optimal"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-black/30 rounded-xl font-mono text-[9px] leading-relaxed text-slate-450 border border-white/5">
                <span className="text-slate-500 uppercase text-[8px] block mb-1">Solidity Compiler Optimization (0.8.24):</span>
                {lang === "RU"
                  ? "Каждый контракт компилируется с оптимизацией на 200 проходов. Используется механизм ERC-2612 Permit для Gasless и безгазовых транзакций со стороны конечного пользователя через мета-подписи ECDSA."
                  : "Every contract compiles utilizing 200 runs optimization setups under EVM Shanghai profiles. Leverages ERC-2612 authorization keys for gasless user execution pathways via meta-transcribed JSON-RPC payloads."}
              </div>
            </div>

            {/* Smart Contract address block section 5.1 */}
            <div className="lg:col-span-5 bg-white/5 border border-white/5 rounded-2xl p-5 space-y-4">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                {lang === "RU" ? "Режим прототипа" : "Prototype mode"}
              </h3>
              
              <div className="space-y-3.5 text-xs text-sans">
                <div className="p-3 bg-black/40 rounded-xl space-y-3 font-mono text-[10.5px] border border-white/5">
                  <div>
                    <span className="text-slate-500 block uppercase text-[8.5px]">{lang === "RU" ? "Сеть разработки и тестов:" : "Interactive Testnet RPC:"}</span>
                    <span className="text-white font-bold block">localhost:3000 + database.json</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase text-[8.5px]">{lang === "RU" ? "Основная рабочая сеть L2:" : "Target L2 Mainnet:"}</span>
                    <span className="text-white font-bold block">Arbitrum One Mainnet</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase text-[8.5px]">{lang === "RU" ? "Стандарты токенов:" : "Token Standards:"}</span>
                    <span className="text-indigo-300 block">ERC-20 (SPK) &amp; ERC-1155 (Multi-Token Shares)</span>
                  </div>
                </div>

                <div className="p-3.5 bg-indigo-500/5 rounded-xl border border-indigo-500/15 space-y-1.5 leading-relaxed">
                  <span className="text-indigo-300 font-mono text-[10px] uppercase font-bold block">{lang === "RU" ? "Защищенность кода:" : "Code Auditing Policy:"}</span>
                  <p className="text-[10px] text-slate-400 leading-relaxed font-sans pr-2">
                    {lang === "RU"
                      ? "Использование проверенных библиотек от OpenZeppelin Contracts гарантирует защиту от атак повторного входа (ReentrancyGuard) и точную криптографическую проверку ключей ECDSA."
                      : "Strict adoption of audited libraries like OpenZeppelin Contracts assures absolute guards against reentrancy vectors and compliant ECDSA public key recovery algorithms."}
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* SUB TAB SPARK MINING REPUTATION GENERATOR */}
      {activeSubTab === "mining" && (
        <div className="space-y-6 animate-fadeIn text-left">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left Box: Control Panel */}
            <div className="lg:col-span-6 bg-white/5 border border-white/5 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-pink-500" />
                  {lang === "RU" ? "Панель Ускорения Валидатора" : "Validator Acceleration Dashboard"}
                </h3>
                <span className="text-[9.5px] font-mono text-pink-300 bg-pink-500/10 px-1.5 py-0.5 rounded border border-pink-500/20">
                  {isMining 
                    ? (lang === "RU" ? "Генерация..." : "Mining in progress...") 
                    : (lang === "RU" ? "Готов к запуску" : "Standby/Ready")}
                </span>
              </div>

              <p className="text-xs text-slate-400 font-sans leading-relaxed pr-2">
                {lang === "RU"
                  ? "Запуск оракула симулирует сбор, верификацию и публикацию хешей лайфхаков на цепи L2 Arbitrum. Каждая успешная валидация вознаграждает вас свободными токенами Spark (SPK) и повышает ваш репутационный статус (REP)."
                  : "Booting security oracles simulates tracking, verifying, and committing photo hashes of executed lifehacks on L2 Arbitrum. Every positive validation awards Spark tokens (SPK) and credentials your active reputation tier."}
              </p>

              {/* Node selection and sound play option */}
              <div className="grid grid-cols-2 gap-3 text-xs font-sans">
                <div className="space-y-1">
                  <span className="text-slate-500 text-[10px] uppercase font-mono block">{lang === "RU" ? "Активная нода:" : "Active oracle node:"}</span>
                  <div className="p-3 bg-black/40 border border-white/10 rounded-xl text-slate-200 font-mono font-semibold">
                    {activeNode}
                  </div>
                </div>
                <div className="space-y-1 font-sans">
                  <span className="text-slate-500 text-[10px] uppercase font-mono block">{lang === "RU" ? "Ретро-эффекты синта:" : "Retro audio synth:"}</span>
                  <button
                    onClick={() => {
                      setSoundOn(!soundOn);
                      playBeep(440, 'sine', 0.1);
                    }}
                    className={`w-full p-2.5 rounded-xl border font-mono text-center cursor-pointer transition-all ${
                      soundOn 
                        ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-300"
                        : "bg-black/20 border-white/5 text-slate-500"
                    }`}
                  >
                    {soundOn ? (lang === "RU" ? "🔊 РЕТРО ЗВУК ВКЛ" : "🔊 SYNTH MUSIC ON") : (lang === "RU" ? "🔇 БЕЗ ЗВУКА" : "🔇 AUDIO MUTED")}
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-450">{lang === "RU" ? "Прогресс валидации блоков:" : "Interactive validation progress:"}</span>
                  <strong className="text-pink-400 font-bold">{miningProgress}%</strong>
                </div>
                <div className="w-full bg-black/40 rounded-full h-3.5 border border-white/5 overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-pink-500 via-indigo-500 to-indigo-400 h-full rounded-full transition-all duration-300 relative"
                    style={{ width: `${miningProgress}%` }}
                  >
                    {isMining && (
                      <span className="absolute inset-0 bg-white/20 animate-pulse" />
                    )}
                  </div>
                </div>
              </div>

              {/* Core trigger button */}
              <button
                disabled={isMining}
                onClick={startMiningCycle}
                className={`w-full py-3.5 rounded-xl flex items-center justify-center space-x-2 font-semibold text-xs transition-all tracking-wider ${
                  isMining
                    ? "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed uppercase"
                    : "bg-gradient-to-r from-pink-500 to-indigo-500 hover:from-pink-450 hover:to-indigo-450 active:scale-95 text-white shadow-lg border border-white/10 cursor-pointer uppercase font-mono font-bold"
                }`}
              >
                <Flame className={`h-4.5 w-4.5 ${isMining ? 'animate-bounce text-pink-400' : 'text-white'}`} />
                <span>
                  {isMining 
                    ? (lang === "RU" ? "Спецификация и расчет цепи..." : "Verifying hashes on-chain...") 
                    : (lang === "RU" ? "ЗАПУСТИТЬ ОРАКУЛ ВАЛИДАЦИИ (+15 SPK)" : "BOOT VALIDATION ORACLE (+15 SPK)")}
                </span>
              </button>
            </div>

            {/* Right Box: Live Terminal Console Output */}
            <div className="lg:col-span-6 bg-slate-950 border border-white/10 rounded-2xl p-5 shadow-2xl space-y-3.5 flex flex-col h-[320px]">
              <div className="flex justify-between items-center pb-2.5 border-b border-white/5">
                <span className="text-[10px] font-mono tracking-widest text-pink-400 uppercase font-bold">L4-CONSOLE SECURE TERMINAL</span>
                <span className="flex space-x-1.5 select-none">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                </span>
              </div>

              {/* Live stream logs block */}
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 font-mono text-[10.5px] leading-relaxed text-slate-400 selection:bg-indigo-500/20">
                {miningLogs.map((log, index) => {
                  let logColor = "text-slate-350";
                  if (log.includes("[FAIL]")) logColor = "text-rose-450 font-bold";
                  if (log.includes("[OK]") || log.includes("верифицирован") || log.includes("начислено") || log.includes("Finalized") || log.includes("successful") || log.includes("broadcasting")) logColor = "text-emerald-400 font-bold";
                  if (log.includes("Инициализация") || log.includes("Initializing") || log.includes("Запрос") || log.includes("Establishing")) logColor = "text-indigo-300";

                  return (
                    <div key={index} className={logColor}>
                      {log}
                    </div>
                  );
                })}
              </div>

              {/* Status footer inside console */}
              <div className="flex justify-between items-center text-[9px] font-mono text-slate-650 border-t border-white/5 pt-2 select-none">
                <span>{lang === "RU" ? "Баланс" : "Balance"}: {sparkBalance} SPK</span>
                <span>{lang === "RU" ? "Репутация" : "Reputation"}: ★ {reputation}</span>
                <span>Arbitrum One SLA-99.8%</span>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
