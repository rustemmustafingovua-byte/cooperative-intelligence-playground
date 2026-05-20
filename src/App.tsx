import React, { useState, useEffect } from "react";
import Header from "./components/Header";
import SettingsModal from "./components/SettingsModal";
import {
  tradeShares,
  submitLifehack,
  upgradeLifehack,
  moderateLifehack,
  updateMetadata,
  importSignedPatent,
} from "./lib/api";
import { TRANSLATIONS as T } from "./lib/translations";
import {
  getOrCreateKeyPair,
  exportPublicKeyToPem,
  signPayload,
  verifySignature,
  calculateCosineSimilarity,
} from "./lib/cryptoUtils";
import AgentPanel from "./components/AgentPanel";
import MarketStats from "./components/MarketStats";
import BrainstormRoom from "./components/BrainstormRoom";
import AddHackModal from "./components/AddHackModal";
import ActionFeed from "./components/ActionFeed";
import NetworkDashboard from "./components/NetworkDashboard";
import { Lifehack, Transaction } from "./types";
import { INITIAL_HACKS } from "./data/initialHacks";
import {
  TRANSLATIONS,
  Language,
  translateCategory,
  getHackTitle,
  getHackDesc,
  getHackEvaluation,
} from "./lib/translations";
import {
  TrendingUp,
  Plus,
  Lightbulb,
  BadgeCheck,
  Compass,
  BarChart3,
  User,
  BookOpen,
  Clock,
  Tag,
  HelpCircle,
  Cpu,
  ShieldAlert,
  Smartphone,
  Download,
  Upload,
} from "lucide-react";
import { useLocalState } from "./useLocalState";

export default function App() {
  // Use custom hook for persisted state
  const {
    lifehacks,
    setLifehacks,
    balance,
    setBalance,
    sparkBalance,
    setSparkBalance,
    reputation,
    setReputation,
    transactions,
    setTransactions,
    setFromServer,
    synced,
  } = useLocalState(INITIAL_HACKS);

  // Main UI and Language states
  const [lang, setLang] = useState<Language>(() => {
    try {
      return (localStorage.getItem("synergy_lang") as Language) || "RU";
    } catch {
      return "RU";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("synergy_lang", lang);
    } catch {}
  }, [lang]);

  const t = TRANSLATIONS[lang];

  const [selectedHackId, setSelectedHackId] = useState<string>("lh-1");
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<
    "market" | "brainstorm" | "portfolio" | "action_feed" | "system_specs"
  >("market");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("Все");
  const [selectedVersion, setSelectedVersion] = useState<string>("Все");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [sortBy, setSortBy] = useState<
    "ticker-desc" | "ticker-asc" | "score-desc" | "version-desc" | "title"
  >("score-desc");

  // Modals / Statuses
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<{
    text: string;
    type: "success" | "info";
  } | null>(null);

  // Helper to synchronize server-like state updates (now local)
  const handleUpdateServerState = (data: any) => {
    if (data.lifehacks) setLifehacks(data.lifehacks);
    if (data.balance !== undefined) setBalance(data.balance);
    if (data.sparkBalance !== undefined) setSparkBalance(data.sparkBalance);
    if (data.reputation !== undefined) setReputation(data.reputation);
    if (data.transactions) setTransactions(data.transactions);
  };

  const importPatentInputRef = React.useRef<HTMLInputElement>(null);

  const handleTriggerImportPatent = () => {
    if (importPatentInputRef.current) {
      importPatentInputRef.current.value = "";
      importPatentInputRef.current.click();
    }
  };

  const handleImportPatentFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      if (text) {
        await processImportPatent(text);
      }
    };
    reader.readAsText(file);
  };

  const processImportPatent = async (jsonStr: string) => {
    try {
      const parsed = JSON.parse(jsonStr.trim());
      if (!parsed.patentData || !parsed.publicKey || !parsed.signature) {
        throw new Error(
          lang === "RU"
            ? "Неверный формат файла крипто-патента"
            : "Invalid crypto-patent file format",
        );
      }

      const { patentData, publicKey, signature } = parsed;

      // 1. Verify cryptographic ECDSA signature
      const payloadStr = JSON.stringify(patentData);
      const isSignatureValid = await verifySignature(
        publicKey,
        payloadStr,
        signature,
      );
      if (!isSignatureValid) {
        throw new Error(
          lang === "RU"
            ? "КРИТИЧЕСКАЯ ОШИБКА: Подпись патента не валидна! Файл поврежден или изменен."
            : "CRITICAL ERROR: Patent signature is invalid! File has been tampered with.",
        );
      }

      // 2. Anti-plagiarism duplicate check using cosine similarity
      for (const existing of lifehacks) {
        const titleSim = calculateCosineSimilarity(
          patentData.title,
          existing.title,
        );
        const descSim = calculateCosineSimilarity(
          patentData.description,
          existing.description,
        );

        if (titleSim > 0.75 || descSim > 0.75) {
          throw new Error(
            lang === "RU"
              ? `ОБНАРУЖЕН ПЛАГИАТ: Данная идея на ${(Math.max(titleSim, descSim) * 100).toFixed(0)}% совпадает с патентом "${existing.title}"!`
              : `PLAGIARISM DETECTED: This idea is ${(Math.max(titleSim, descSim) * 100).toFixed(0)}% similar to patent "${existing.title}"!`,
          );
        }
      }

      const data = await importSignedPatent({
        patentData,
        publicKey,
        signature,
        did: parsed.did,
      });
      setFromServer(data);

      const imported =
        data.lifehacks.find((lh) => lh.signature === signature) ||
        data.lifehacks[0];

      setToastMsg({
        text:
          lang === "RU"
            ? `Успешно импортирован патент "${patentData.title}"! Подпись верифицирована.`
            : `Successfully imported patent "${patentData.title}"! Signature verified.`,
        type: "success",
      });
      setTimeout(() => setToastMsg(null), 4000);
      if (imported) setSelectedHackId(imported.id);
    } catch (err: any) {
      console.error("Import patent processing failed:", err);
      alert(
        err.message ||
          (lang === "RU" ? "Ошибка импорта патента" : "Import patent failed"),
      );
    }
  };

  const handleExportPatent = async (hack: Lifehack) => {
    try {
      const keyPair = await getOrCreateKeyPair();
      const pubPem = await exportPublicKeyToPem(keyPair.publicKey);

      const patentData = {
        id: hack.id,
        title: hack.title,
        description: hack.description,
        category: hack.category,
        author: hack.author,
        score: hack.score,
        evaluations: hack.evaluations,
        createdAt: hack.createdAt || new Date().toISOString(),
        version: hack.version,
      };

      const payloadStr = JSON.stringify(patentData);
      const signatureHex = await signPayload(keyPair.privateKey, payloadStr);

      const signedPatent = {
        patentData,
        publicKey: pubPem,
        did: `did:key:z6Mkulocal${hack.id.replace(/[^a-z0-9]/gi, "").slice(0, 12)}`,
        signature: signatureHex,
      };

      const blob = new Blob([JSON.stringify(signedPatent, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `patent_${hack.title.toLowerCase().replace(/\s+/g, "_")}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setToastMsg({
        text:
          lang === "RU"
            ? "Крипто-патент успешно экспортирован!"
            : "Crypto-patent exported successfully!",
        type: "info",
      });
      setTimeout(() => setToastMsg(null), 4000);
    } catch (err) {
      console.error("Export patent failed:", err);
      setToastMsg({
        text:
          lang === "RU"
            ? "Ошибка экспорта патента (создайте DID в кошельке)"
            : "Patent export failed (ensure DID is created)",
        type: "info",
      });
      setTimeout(() => setToastMsg(null), 4000);
    }
  };

  useEffect(() => {
    if (synced) setIsLoading(false);
  }, [synced]);

  const isApproved = (lh: Lifehack) =>
    !lh.moderationStatus || lh.moderationStatus === "approved";

  const catalogLifehacks = lifehacks.filter(isApproved);
  const pendingLifehacks = lifehacks.filter(
    (lh) => lh.moderationStatus === "pending",
  );

  // Calculate Cumulative Portfolio Value (Sum of all owned shares * current ticker prices)
  const portfolioValue = catalogLifehacks.reduce((total, hack) => {
    return total + hack.sharesOwned * hack.ticker;
  }, 0);

  const categories: string[] = [
    "Все",
    ...Array.from(new Set(catalogLifehacks.map((lh) => lh.category))),
  ].map(String);
  const versions: string[] = [
    "Все",
    ...Array.from(new Set(catalogLifehacks.map((lh) => lh.version.toString()))),
  ]
    .map(String)
    .sort();

  const filteredLifehacks = catalogLifehacks
    .filter((lh) => {
      const matchesCategory =
        selectedCategory === "Все" || lh.category === selectedCategory;
      const matchesVersion =
        selectedVersion === "Все" || lh.version.toString() === selectedVersion;
      const matchesSearch =
        lh.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lh.description.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesCategory && matchesVersion && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === "ticker-desc") return b.ticker - a.ticker;
      if (sortBy === "ticker-asc") return a.ticker - b.ticker;
      if (sortBy === "score-desc") return b.score - a.score;
      if (sortBy === "version-desc") return b.version - a.version;
      if (sortBy === "title") return a.title.localeCompare(b.title);
      return 0;
    });

  const selectedHack =
    filteredLifehacks.find((h) => h.id === selectedHackId) ||
    filteredLifehacks[0] ||
    catalogLifehacks[0];

  // Show auto-fading toast
  const showToast = (text: string, type: "success" | "info" = "success") => {
    setToastMsg({ text, type });
    setTimeout(() => {
      setToastMsg(null);
    }, 4000);
  };

  // Trade handler (governs asset trading)
  const handleTrade = async (
    hackId: string,
    type: "BUY" | "SELL",
    amount: number,
  ) => {
    try {
      const targetHack = catalogLifehacks.find((lh) => lh.id === hackId);
      if (!targetHack) {
        showToast(
          lang === "RU" ? "Ассет не найден" : "Asset not found",
          "info",
        );
        return;
      }
      const data = await tradeShares(hackId, type, amount);
      setFromServer(data);
      const tx = data.transactions[0];
      const totalValue = tx?.cost ?? amount * targetHack.ticker;
      showToast(
        type === "BUY"
          ? lang === "RU"
            ? `Куплено ${amount} акций «${getHackTitle(targetHack, lang)}» за ${totalValue.toFixed(2)} IQC`
            : `Bought ${amount} shares of "${getHackTitle(targetHack, lang)}" for ${totalValue.toFixed(2)} IQC`
          : lang === "RU"
            ? `Продано ${amount} акций «${getHackTitle(targetHack, lang)}» за ${totalValue.toFixed(2)} IQC`
            : `Sold ${amount} shares of "${getHackTitle(targetHack, lang)}" for ${totalValue.toFixed(2)} IQC`,
        "success",
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      showToast(
        msg || (lang === "RU" ? "Ошибка транзакции" : "Transaction error"),
        "info",
      );
    }
  };

  // Brainstorm room handler (mutates target hack to Version 2)
  const handleApplyUpgrade = async (
    hackId: string,
    upgradedTitle: string,
    upgradedDescription: string,
    mutationScore: number,
    newPrice: number,
  ) => {
    try {
      const targetHack = lifehacks.find((h) => h.id === hackId);
      if (!targetHack) {
        showToast(
          lang === "RU" ? "Ассет не найден" : "Asset not found",
          "info",
        );
        return;
      }

      const nextVersion = targetHack.version + 1;

      const data = await upgradeLifehack({
        hackId,
        upgradedTitle,
        upgradedDescription,
        mutationScore,
        newPrice,
      });
      setFromServer(data);
      showToast(
        lang === "RU"
          ? `Лайфхак успешно эволюционировал до версии v${nextVersion}!`
          : `Lifehack successfully evolved to version v${nextVersion}!`,
        "success",
      );
      setActiveTab("market");
    } catch (err) {
      console.error("Upgrade error:", err);
      showToast(lang === "RU" ? "Ошибка эволюции" : "Evolution error", "info");
    }
  };

  // Custom lifehack submission handler
  const handleAddHack = async (
    title: string,
    description: string,
    category: string,
    evaluations: any,
  ): Promise<boolean> => {
    try {
      const startPrice =
        parseFloat(
          evaluations?.market_ticker ||
            evaluations?.tech_wizard?.score ||
            "50.00",
        ) || 50.0;
      const data = await submitLifehack({
        title,
        description,
        category,
        evaluations,
      });
      setFromServer(data);
      const created =
        data.lifehacks.find(
          (lh) => lh.title === title && lh.moderationStatus === "pending",
        ) || data.lifehacks[0];
      if (created) setSelectedHackId(created.id);
      showToast(
        T[lang].newHackAdded
          .replace("{title}", title)
          .replace("{price}", startPrice.toFixed(2)),
        "success",
      );
      setActiveTab("action_feed");
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      showToast(
        msg ||
          (lang === "RU" ? "Не удалось создать лот" : "Failed to create lot"),
        "info",
      );
      return false;
    }
  };

  const handleModerate = async (
    hackId: string,
    action: "approve" | "reject",
  ) => {
    try {
      const data = await moderateLifehack(hackId, action);
      setFromServer(data);
      showToast(
        lang === "RU"
          ? action === "approve"
            ? "Лайфхак одобрен"
            : "Лайфхак отклонён"
          : action === "approve"
            ? "Lifehack approved"
            : "Lifehack rejected",
        "success",
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      showToast(msg, "info");
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 font-sans selection:bg-indigo-500/30 selection:text-white relative overflow-x-hidden flex flex-col">
      {/* Background Mesh Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/20 rounded-full blur-[120px] pointer-events-none z-0"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-purple-600/20 rounded-full blur-[150px] pointer-events-none z-0"></div>
      <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-indigo-500/15 rounded-full blur-[100px] pointer-events-none z-0"></div>

      <div className="relative z-10 grow flex flex-col w-full">
        {/* Sleek cyber header */}
        <Header
          balance={balance}
          portfolioValue={portfolioValue}
          trendingTicker={getHackTitle(
            catalogLifehacks[0] || { id: "lh-1", title: "Органайзер" },
            lang,
          )}
          sparkBalance={sparkBalance}
          reputation={reputation}
          lang={lang}
          onLanguageChange={setLang}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        <p className="max-w-7xl mx-auto px-4 sm:px-6 -mt-2 mb-2 text-[10px] font-mono text-amber-200/90 bg-amber-500/10 border border-amber-500/20 rounded-lg py-2">
          {t.prototypeBanner}
        </p>

        {/* Main Container */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 w-full grow">
          {/* Upper Dashboard Tab Controls */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white/5 backdrop-blur-xl p-2.5 rounded-2xl border border-white/10 gap-4 shadow-lg">
            {/* Tabs */}
            <div className="flex flex-wrap bg-black/20 p-1.5 rounded-xl border border-white/5 gap-1">
              <button
                onClick={() => setActiveTab("market")}
                className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  activeTab === "market"
                    ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Compass className="h-4 w-4" />
                <span>{t.tabMarket}</span>
              </button>

              <button
                onClick={() => setActiveTab("brainstorm")}
                className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  activeTab === "brainstorm"
                    ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Cpu className="h-4 w-4 animate-pulse text-indigo-300" />
                <span>{t.tabBrainstorm}</span>
              </button>

              <button
                onClick={() => setActiveTab("portfolio")}
                className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  activeTab === "portfolio"
                    ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <BarChart3 className="h-4 w-4" />
                <span>{t.tabPortfolio}</span>
              </button>

              <button
                onClick={() => setActiveTab("action_feed")}
                className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  activeTab === "action_feed"
                    ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Smartphone className="h-4 w-4 text-pink-300" />
                <span>{t.tabActionFeed}</span>
              </button>

              <button
                onClick={() => setActiveTab("system_specs")}
                className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  activeTab === "system_specs"
                    ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Cpu className="h-4 w-4 text-amber-300 animate-pulse" />
                <span>{t.tabSystemSpecs}</span>
              </button>
            </div>

            {/* Call-to-Action */}
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <button
                onClick={handleTriggerImportPatent}
                className="flex items-center space-x-2 px-5 py-2.5 bg-white/5 hover:bg-white/10 active:scale-95 text-slate-200 font-semibold text-xs rounded-xl shadow-lg border border-white/10 transition-all cursor-pointer justify-center"
              >
                <Upload className="h-4 w-4 text-violet-400" />
                <span>
                  {lang === "RU" ? "Импорт патента" : "Import Patent"}
                </span>
              </button>
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center space-x-2 px-5 py-2.5 bg-indigo-500 hover:bg-indigo-400 active:scale-95 text-white font-semibold text-xs rounded-xl shadow-lg border border-white/10 transition-all cursor-pointer justify-center"
              >
                <Plus className="h-4 w-4" />
                <span>{t.addNewLhBtn}</span>
              </button>
              <input
                type="file"
                ref={importPatentInputRef}
                style={{ display: "none" }}
                accept=".json"
                onChange={handleImportPatentFile}
              />
            </div>
          </div>

          {/* Global Action Toast Notification */}
          {toastMsg && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-md rounded-xl text-xs text-emerald-300 flex items-center space-x-2 animate-fadeIn shadow-lg">
              <BadgeCheck className="h-4 w-4 text-emerald-400" />
              <span>{toastMsg.text}</span>
            </div>
          )}

          {/* TAB WORKSPACE ROUTINGS */}

          {activeTab === "market" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10 animate-fadeIn">
              {/* Left: Active exchange listings */}
              <div className="lg:col-span-4 space-y-4">
                <div className="flex justify-between items-center px-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    {t.availableAssets}
                  </span>
                  <span className="text-[10px] font-mono text-indigo-300 bg-white/10 border border-white/10 px-1.5 py-0.5 rounded">
                    {filteredLifehacks.length} {t.outOf} {lifehacks.length}{" "}
                    {t.lotsCount}
                  </span>
                </div>

                {/* Category & Version Filters Panel */}
                <div className="space-y-2.5 bg-white/5 border border-white/10 p-3 rounded-2xl backdrop-blur-md">
                  {/* Search Term input */}
                  <div className="space-y-1">
                    <label className="text-[9.5px] text-slate-400 font-mono block">
                      {t.searchLabel}
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder={t.searchPlaceholder}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-slate-900/80 border border-white/10 rounded-lg pl-2.5 pr-8 py-1.5 text-xs text-white outline-none focus:border-indigo-500 placeholder-slate-500"
                      />
                      {searchTerm && (
                        <button
                          onClick={() => setSearchTerm("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs font-bold leading-none cursor-pointer"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[9.5px] text-slate-400 font-mono block">
                        {t.categoryLabel}
                      </label>
                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="w-full bg-slate-900/80 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white outline-none focus:border-indigo-500 cursor-pointer"
                      >
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>
                            {translateCategory(cat, lang)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9.5px] text-slate-400 font-mono block">
                        {t.versionLabel}
                      </label>
                      <select
                        value={selectedVersion}
                        onChange={(e) => setSelectedVersion(e.target.value)}
                        className="w-full bg-slate-900/80 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white outline-none focus:border-indigo-500 cursor-pointer"
                      >
                        {versions.map((ver) => (
                          <option key={ver} value={ver}>
                            {ver === "Все"
                              ? lang === "RU"
                                ? "Все версии"
                                : "All Versions"
                              : `v${ver}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9.5px] text-slate-400 font-mono block">
                      {t.sortLabel}
                    </label>
                    <select
                      value={sortBy}
                      onChange={(e: any) => setSortBy(e.target.value)}
                      className="w-full bg-slate-900/80 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="score-desc">{t.sortScoreDesc}</option>
                      <option value="ticker-desc">{t.sortTickerDesc}</option>
                      <option value="ticker-asc">{t.sortTickerAsc}</option>
                      <option value="version-desc">{t.sortVersionDesc}</option>
                      <option value="title">{t.sortTitle}</option>
                    </select>
                  </div>

                  {/* Reset button if any filter is set */}
                  {(selectedCategory !== "Все" ||
                    selectedVersion !== "Все" ||
                    searchTerm !== "" ||
                    sortBy !== "score-desc") && (
                    <button
                      onClick={() => {
                        setSelectedCategory("Все");
                        setSelectedVersion("Все");
                        setSearchTerm("");
                        setSortBy("score-desc");
                      }}
                      className="w-full text-center py-1 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-indigo-300 rounded-lg transition-all cursor-pointer"
                    >
                      {t.resetFilters}
                    </button>
                  )}
                </div>

                <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
                  {filteredLifehacks.length === 0 ? (
                    <div className="p-8 text-center bg-white/5 border border-white/10 rounded-2xl text-xs text-slate-400 font-sans">
                      {t.noLotsFound}
                    </div>
                  ) : (
                    filteredLifehacks.map((lh) => {
                      const isSelected = lh.id === selectedHackId;

                      return (
                        <div
                          key={lh.id}
                          onClick={() => setSelectedHackId(lh.id)}
                          className={`p-4 rounded-2xl border text-left cursor-pointer transition-all ${
                            isSelected
                              ? "bg-white/10 border-indigo-500/50 shadow-lg shadow-indigo-500/10 backdrop-blur-md"
                              : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20"
                          }`}
                        >
                          <div className="flex justify-between items-start mb-1.5">
                            <span className="text-[9.5px] font-mono tracking-wider text-indigo-300 uppercase bg-black/30 px-2 py-0.5 rounded border border-white/5">
                              {translateCategory(lh.category, lang)}
                            </span>
                            <div className="text-right">
                              <span className="font-mono text-xs font-bold text-white block">
                                {lh.ticker.toFixed(2)}{" "}
                                <span className="text-[9px] text-slate-400 font-normal">
                                  IQC
                                </span>
                              </span>
                            </div>
                          </div>

                          <h3 className="font-sans font-semibold text-[13.5px] text-white line-clamp-1">
                            {getHackTitle(lh, lang)}
                          </h3>
                          <p className="text-[11.5px] text-slate-400 line-clamp-2 mt-1 leading-normal font-sans">
                            {getHackDesc(lh, lang)}
                          </p>

                          {/* Bottom stats inside card */}
                          <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-white/5 text-[10px] font-mono">
                            <div className="flex items-center space-x-3 text-slate-400">
                              <span>v{lh.version}</span>
                              <span>•</span>
                              <span>
                                {t.overallScore}{" "}
                                <strong className="text-slate-300 font-mono">
                                  {lh.score}
                                </strong>
                              </span>
                            </div>

                            {lh.sharesOwned > 0 && (
                              <span className="bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 px-1.5 rounded text-[9.5px]">
                                {t.youHaveShares.replace(
                                  "{amount}",
                                  lh.sharesOwned.toString(),
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right: Trading Hall Detailing / Graph / Expert Evaluations */}
              <div className="lg:col-span-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  {/* Main Stats Graph and buy/sell panel */}
                  <div className="md:col-span-7">
                    <MarketStats
                      selectedHack={selectedHack}
                      balance={balance}
                      onTrade={handleTrade}
                      lang={lang}
                    />
                  </div>

                  {/* Cooperative Agent Panel reviews */}
                  <div className="md:col-span-5 bg-white/5 backdrop-blur-lg rounded-3xl border border-white/10 p-5 shadow-xl self-start space-y-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="text-[9.5px] font-mono tracking-wider text-slate-400 uppercase block">
                          {t.critiqueTitle}
                        </span>
                        <h4 className="text-xs text-white font-semibold mt-0.5">
                          {lang === "RU"
                            ? "Внутренний аудит ИИ"
                            : "Internal AI Audit"}
                        </h4>
                      </div>
                      <button
                        onClick={() => handleExportPatent(selectedHack)}
                        className="px-2 py-1 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/20 text-indigo-300 font-mono text-[10px] rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="h-3 w-3" />
                        <span>{lang === "RU" ? "Экспорт" : "Export"}</span>
                      </button>
                    </div>

                    <div className="space-y-3 max-h-95 overflow-y-auto pr-1">
                      {/* Tech evaluation */}
                      <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                        <div className="flex justify-between items-center mb-1 text-xs">
                          <span className="text-slate-200 font-semibold flex items-center gap-1">
                            🤖 {lang === "RU" ? "БытТек" : "TechWizard"}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-blue-300 bg-blue-500/20 px-1.5 py-0.5 rounded border border-blue-500/30">
                            {selectedHack.evaluations.tech_wizard.score}/100
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-sans leading-normal">
                          {getHackEvaluation(selectedHack, "tech_wizard", lang)}
                        </p>
                      </div>

                      {/* Eco evaluation */}
                      <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                        <div className="flex justify-between items-center mb-1 text-xs">
                          <span className="text-slate-200 font-semibold flex items-center gap-1">
                            🌿{" "}
                            {lang === "RU" ? "ЭкоСбережение" : "EcoOptimizer"}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-emerald-300 bg-emerald-500/20 px-1.5 py-0.5 rounded border border-emerald-500/30">
                            {selectedHack.evaluations.eco_optimist.score}/100
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-sans leading-normal">
                          {getHackEvaluation(
                            selectedHack,
                            "eco_optimist",
                            lang,
                          )}
                        </p>
                      </div>

                      {/* Budget evaluation */}
                      <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                        <div className="flex justify-between items-center mb-1 text-xs">
                          <span className="text-slate-200 font-semibold flex items-center gap-1">
                            💰 {lang === "RU" ? "БюджетОптима" : "BudgetMaster"}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded border border-amber-500/30">
                            {selectedHack.evaluations.budget_master.score}/100
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-sans leading-normal">
                          {getHackEvaluation(
                            selectedHack,
                            "budget_master",
                            lang,
                          )}
                        </p>
                      </div>

                      {/* Time evaluation */}
                      <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                        <div className="flex justify-between items-center mb-1 text-xs">
                          <span className="text-slate-200 font-semibold flex items-center gap-1">
                            ⚡ {lang === "RU" ? "ТаймХакер" : "TimeSaver"}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-violet-300 bg-violet-500/20 px-1.5 py-0.5 rounded border border-violet-500/30">
                            {selectedHack.evaluations.time_saver.score}/100
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-sans leading-normal">
                          {getHackEvaluation(selectedHack, "time_saver", lang)}
                        </p>
                      </div>
                    </div>

                    <div className="p-2.5 bg-black/20 rounded-lg text-[10px] text-slate-400 leading-normal border border-white/5">
                      🔬{" "}
                      <strong className="text-slate-300">
                        {t.summaryOpinion}:
                      </strong>{" "}
                      {getHackEvaluation(selectedHack, "summary", lang)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "brainstorm" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10 animate-fadeIn">
              <div className="lg:col-span-8">
                <BrainstormRoom
                  lifehacks={catalogLifehacks}
                  selectedHackId={selectedHackId}
                  onApplyUpgrade={handleApplyUpgrade}
                  lang={lang}
                />
              </div>
              <div className="lg:col-span-4">
                <AgentPanel lang={lang} />
              </div>
            </div>
          )}

          {/* Portfolio view ledger */}
          {activeTab === "portfolio" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10 animate-fadeIn">
              {/* Statistics */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-3xl p-6 shadow-xl space-y-5">
                  <h3 className="font-display font-semibold text-white text-base">
                    {lang === "RU"
                      ? "Статистика Портфеля"
                      : "Portfolio Performance Statistics"}
                  </h3>

                  <div className="space-y-4 font-mono">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">
                        {lang === "RU"
                          ? "Стоимость активов в акциях:"
                          : "Asset Valuation in Shares:"}
                      </span>
                      <span className="font-bold text-indigo-300">
                        {portfolioValue.toFixed(2)} IQC
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">
                        {lang === "RU"
                          ? "Свободные монеты на балансе:"
                          : "Liquid IQC Balance:"}
                      </span>
                      <span className="font-bold text-amber-400">
                        {balance.toFixed(2)} IQC
                      </span>
                    </div>
                    <div className="flex justify-between items-center border-t border-white/5 pt-3 text-sm">
                      <span className="text-slate-200 font-semibold font-sans">
                        {lang === "RU"
                          ? "Суммарный капитал (Net Worth):"
                          : "Net Capital Wealth:"}
                      </span>
                      <span className="font-bold text-white">
                        {(balance + portfolioValue).toFixed(2)} IQC
                      </span>
                    </div>
                  </div>

                  <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-xs text-indigo-300">
                    ⚡{" "}
                    <strong>
                      {lang === "RU"
                        ? "Внимание инвестора:"
                        : "Investor Alert:"}
                    </strong>{" "}
                    {lang === "RU"
                      ? "Если вы инвестировали в обычные лайфхаки версии 1, у вас высокий потенциал заработать! Перейдите во вкладку Лаборатория ИИ, проведите мозговой штурм и выпустите версию v2. Акции мгновенно взлетят, а вы приумножите котировочную прибыль!"
                      : "If you have investments in custom v1 patents, you are sitting on substantial yield leverage! Head to the AI Laboratory tab, run collaborative brainstorm debates and generate mutated v2 stocks for instant growth!"}
                  </div>
                </div>

                {/* List of custom investments */}
                <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-3xl p-6 shadow-xl space-y-4">
                  <h3 className="font-display font-semibold text-white text-base">
                    {lang === "RU"
                      ? "Ваши доли в патентах"
                      : "Your Patent Holdings"}
                  </h3>

                  <div className="space-y-3">
                    {lifehacks.filter((h) => h.sharesOwned > 0).length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-4">
                        {lang === "RU"
                          ? "Вы пока не приобрели акций ни одного лайфхака на бирже."
                          : "You do not own any intellectual assets on the exchange floor yet."}
                      </p>
                    ) : (
                      lifehacks
                        .filter((h) => h.sharesOwned > 0)
                        .map((h) => (
                          <div
                            key={h.id}
                            className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5"
                          >
                            <div>
                              <h4 className="text-xs font-semibold text-white truncate max-w-40">
                                {getHackTitle(h, lang)}
                              </h4>
                              <span className="text-[10px] font-mono text-slate-400">
                                {h.sharesOwned}{" "}
                                {lang === "RU" ? "акций" : "shares"} • v
                                {h.version}
                              </span>
                            </div>
                            <div className="text-right font-mono text-xs">
                              <span className="text-slate-100 font-bold block">
                                {(h.sharesOwned * h.ticker).toFixed(2)} IQC
                              </span>
                              <span className="text-[9.5px] text-slate-400 font-medium">
                                {lang === "RU" ? "курс: " : "rate: "}
                                {h.ticker.toFixed(2)}
                              </span>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </div>

              {/* History of operations */}
              <div className="lg:col-span-8 bg-white/5 backdrop-blur-lg border border-white/10 rounded-3xl p-6 shadow-xl">
                <h3 className="font-display font-semibold text-white text-base mb-4">
                  {lang === "RU"
                    ? "Журнал совершенных транзакций"
                    : "Intellectual Property Transaction Log"}
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-400 font-mono">
                    <thead className="bg-black/20 text-slate-400 border-b border-white/5">
                      <tr>
                        <th className="py-3 px-4 font-mono uppercase text-[9px]">
                          {lang === "RU" ? "Время" : "Timestamp"}
                        </th>
                        <th className="py-3 px-4 font-mono uppercase text-[9px]">
                          {lang === "RU" ? "Трейдер" : "Trader"}
                        </th>
                        <th className="py-3 px-4 font-mono uppercase text-[9px]">
                          {lang === "RU" ? "Лот" : "Asset Patent"}
                        </th>
                        <th className="py-3 px-4 font-mono uppercase text-[9px]">
                          {lang === "RU" ? "Операция" : "Operation"}
                        </th>
                        <th className="py-3 px-4 font-mono uppercase text-[9px]">
                          {lang === "RU" ? "Объем (акций)" : "Volume (shares)"}
                        </th>
                        <th className="py-3 px-4 font-mono uppercase text-[9px]">
                          {lang === "RU" ? "Цена за шт." : "Price per share"}
                        </th>
                        <th className="py-3 px-4 font-mono uppercase text-[9px]">
                          {lang === "RU" ? "Сумма" : "Total Net Vol"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {transactions.map((tx) => {
                        const associatedHack = lifehacks.find(
                          (lh) =>
                            lh.title === tx.hackTitle ||
                            lh.ticker === tx.pricePerShare,
                        );
                        const translatedTitle = associatedHack
                          ? getHackTitle(associatedHack, lang)
                          : tx.hackTitle;

                        return (
                          <tr key={tx.id} className="hover:bg-white/5">
                            <td className="py-3.5 px-4 text-slate-500 text-[10.5px]">
                              {new Date(tx.timestamp).toLocaleString(
                                lang === "RU" ? "ru-RU" : "en-US",
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  second: "2-digit",
                                },
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-indigo-300 font-semibold font-sans">
                              {tx.trader || (lang === "RU" ? "Вы" : "You")}
                            </td>
                            <td className="py-3.5 px-4 font-sans text-slate-200 font-medium">
                              {translatedTitle}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[9.5px] font-bold ${
                                  tx.type === "BUY"
                                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                    : tx.type === "SWAP"
                                      ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                                      : "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                                }`}
                              >
                                {tx.type === "BUY"
                                  ? lang === "RU"
                                    ? "ПОКУПКА"
                                    : "BUY"
                                  : tx.type === "SWAP"
                                    ? lang === "RU"
                                      ? "ОБМЕН"
                                      : "SWAP"
                                    : lang === "RU"
                                      ? "ПРОДАЖА"
                                      : "SELL"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-300 font-semibold">
                              {tx.amount}
                            </td>
                            <td className="py-3.5 px-4 text-slate-400 font-semibold">
                              {tx.pricePerShare.toFixed(2)} IQC
                            </td>
                            <td
                              className={`py-3.5 px-4 font-bold ${tx.type === "BUY" ? "text-rose-400" : tx.type === "SWAP" ? "text-indigo-300" : "text-emerald-400"}`}
                            >
                              {tx.type === "BUY"
                                ? "-"
                                : tx.type === "SWAP"
                                  ? "≈"
                                  : "+"}
                              {tx.cost.toFixed(2)} IQC
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "action_feed" && (
            <div className="relative z-10 animate-fadeIn text-left">
              <ActionFeed
                lifehacks={lifehacks}
                pendingLifehacks={pendingLifehacks}
                balance={sparkBalance}
                onModerate={handleModerate}
                onUpdateBalanceAndRep={async (addSpark, addRep) => {
                  try {
                    const data = await updateMetadata({
                      sparkBalance: sparkBalance + addSpark,
                      reputation: reputation + addRep,
                    });
                    setFromServer(data);
                    showToast(
                      lang === "RU"
                        ? `Успешно верифицировано! Зачислено: +${addSpark} SPK, +${addRep} REP`
                        : `Successfully verified! Dispatched: +${addSpark} SPK, +${addRep} REP`,
                      "success",
                    );
                  } catch {
                    setSparkBalance(sparkBalance + addSpark);
                    setReputation(reputation + addRep);
                  }
                }}
                onAddNewHack={handleAddHack}
                lang={lang}
              />
            </div>
          )}

          {activeTab === "system_specs" && (
            <div className="relative z-10 animate-fadeIn text-left">
              <NetworkDashboard
                sparkBalance={sparkBalance}
                reputation={reputation}
                onUpdateMetadata={async (newSpark, newRep) => {
                  try {
                    const data = await updateMetadata({
                      sparkBalance: newSpark,
                      reputation: newRep,
                    });
                    setFromServer(data);
                  } catch {
                    setSparkBalance(newSpark);
                    setReputation(newRep);
                  }
                  showToast(t.saveSuccess, "success");
                }}
                lang={lang}
              />
            </div>
          )}
        </main>

        {/* Add Hack Modal dialogue form */}
        {isAddModalOpen && (
          <AddHackModal
            onClose={() => setIsAddModalOpen(false)}
            onSubmit={handleAddHack}
            lang={lang}
          />
        )}

        {/* Web3/Web5 Portal Modal */}
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          lang={lang}
        />
      </div>
    </div>
  );
}
