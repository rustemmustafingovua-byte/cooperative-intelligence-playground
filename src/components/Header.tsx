import React from "react";
import { TrendingUp, Settings, Cpu, Activity, Lightbulb, Languages, HardDrive } from "lucide-react";
import { TRANSLATIONS, Language } from "../lib/translations";

interface HeaderProps {
  balance: number;
  portfolioValue: number;
  trendingTicker: string;
  sparkBalance?: number;
  reputation?: number;
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  onOpenSettings: () => void;
}

export default function Header({
  balance,
  portfolioValue,
  trendingTicker,
  sparkBalance = 150,
  reputation = 45,
  lang,
  onLanguageChange,
  onOpenSettings,
}: HeaderProps) {
  const t = TRANSLATIONS[lang];

  const handleLangToggle = (selected: Language) => {
    if (selected !== lang) onLanguageChange(selected);
  };

  return (
    <header className="border-b border-white/10 bg-white/5 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row justify-between items-center py-3 md:h-16 gap-3">
          <div className="flex items-center space-x-3 w-full md:w-auto">
            <div className="p-2 bg-indigo-500 rounded-xl pulsate-cyber shadow-lg shadow-indigo-500/20 shrink-0">
              <Cpu className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="font-display font-medium tracking-tight text-lg sm:text-xl text-white flex items-center gap-1.5 leading-none">
                {t.appName}
                <span className="text-[9px] font-mono tracking-widest uppercase bg-indigo-500/25 text-indigo-300 px-1.5 py-0.5 rounded border border-white/10 leading-none">
                  {t.appVersionBadge}
                </span>
              </h1>
              <p className="text-[10px] sm:text-[10.5px] font-sans text-slate-400 mt-1">{t.appSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center justify-between md:justify-end space-x-4 w-full md:w-auto">
            <div className="hidden lg:flex items-center space-x-4 text-xs text-slate-300">
              <div className="flex items-center space-x-2 bg-white/5 py-1.5 px-3 rounded-lg border border-white/10">
                <Activity className="h-4 w-4 text-emerald-400 animate-pulse" />
                <div>
                  <span className="text-slate-500 font-mono block text-[9px] uppercase">{t.aiActivityIndex}</span>
                  <span className="font-mono text-emerald-400 font-semibold">{t.aiActivityValue}</span>
                </div>
              </div>
              <div className="flex items-center space-x-2 bg-white/5 py-1.5 px-3 rounded-lg border border-white/10">
                <TrendingUp className="h-4 w-4 text-blue-400" />
                <div>
                  <span className="text-slate-500 font-mono block text-[9px] uppercase">{t.currentTrend}</span>
                  <span className="font-mono text-blue-400 font-semibold truncate max-w-[120px] block">{trendingTicker}</span>
                </div>
              </div>
            </div>

            <div
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 font-mono text-[10px] font-bold shrink-0"
              title={t.autonomousHint}
            >
              <HardDrive className="w-3.5 h-3.5" />
              {t.autonomousBadge}
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 font-mono text-[10px] font-bold text-slate-300 hover:text-white cursor-pointer shrink-0"
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span>{t.settingsBtn}</span>
            </button>

            <div className="flex items-center bg-black/40 border border-white/10 rounded-xl p-1 gap-1 shrink-0">
              <div className="pl-1.5 pr-0.5 text-slate-400">
                <Languages className="w-3.5 h-3.5" />
              </div>
              <button type="button" onClick={() => handleLangToggle("RU")} className={`px-2.5 py-1 text-[10px] font-mono rounded-lg font-bold transition-all cursor-pointer ${lang === "RU" ? "bg-indigo-500 text-white shadow" : "text-slate-400 hover:text-white"}`}>
                RU
              </button>
              <button type="button" onClick={() => handleLangToggle("EN")} className={`px-2.5 py-1 text-[10px] font-mono rounded-lg font-bold transition-all cursor-pointer ${lang === "EN" ? "bg-indigo-500 text-white shadow" : "text-slate-400 hover:text-white"}`}>
                EN
              </button>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-xl p-1 flex items-center space-x-1 sm:space-x-3 shrink-0">
              <div className="px-2 py-0.5">
                <span className="text-slate-500 font-mono text-[8px] block uppercase leading-none">{t.walletBalance}</span>
                <span className="font-mono text-amber-400 font-bold text-xs sm:text-sm mt-0.5 block leading-none">
                  {balance.toFixed(1)} <span className="text-[8px] text-slate-500">IQC</span>
                </span>
              </div>
              <div className="px-2 py-0.5 border-l border-white/10">
                <span className="text-slate-500 font-mono text-[8px] block uppercase leading-none">{t.sparkPower}</span>
                <span className="font-mono text-pink-400 font-bold text-xs sm:text-sm mt-0.5 block leading-none">
                  {sparkBalance} <span className="text-[8px] text-slate-500">SPK</span>
                </span>
              </div>
              <div className="px-2 py-0.5 border-l border-white/10 hidden sm:block">
                <span className="text-slate-500 font-mono text-[8px] block uppercase leading-none">{t.reputation}</span>
                <span className="font-mono text-emerald-400 font-bold text-xs sm:text-sm mt-0.5 block leading-none">★ {reputation}</span>
              </div>
              <div className="px-2 py-0.5 border-l border-white/10">
                <span className="text-slate-500 font-mono text-[8px] block uppercase leading-none">{t.shares}</span>
                <div className="flex items-center space-x-0.5 mt-0.5">
                  <TrendingUp className="h-3 w-3 text-indigo-400 shrink-0" />
                  <span className="font-mono text-indigo-300 font-bold text-xs sm:text-sm leading-none">
                    {portfolioValue.toFixed(1)} <span className="text-[8px] text-slate-500">IQC</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-black/20 border-t border-b border-white/5 py-1 px-4 overflow-hidden">
        <div className="max-w-7xl mx-auto flex items-center text-[10px] font-mono whitespace-nowrap text-slate-400">
          <span className="bg-indigo-500/20 text-indigo-300 font-bold px-1.5 py-0.5 rounded mr-3 uppercase text-[8.5px] tracking-wider flex items-center gap-1 shrink-0">
            <Lightbulb className="w-3 h-3 text-indigo-300 shrink-0" /> {t.tickerTapePrefix}
          </span>
          <div className="animate-pulse inline-block mr-4 truncate">{t.tickerTapeText}</div>
        </div>
      </div>
    </header>
  );
}
