import React, { useState } from "react";
import { TrendingUp, TrendingDown, DollarSign, ArrowUpRight, ArrowDownRight, Award, ChevronRight, Activity } from "lucide-react";
import { Lifehack } from "../types";
import { TRANSLATIONS, Language, translateCategory, getHackTitle } from "../lib/translations";

interface MarketStatsProps {
  selectedHack: Lifehack;
  balance: number;
  onTrade: (hackId: string, type: 'BUY' | 'SELL', amount: number) => void;
  lang: Language;
}

export default function MarketStats({ selectedHack, balance, onTrade, lang }: MarketStatsProps) {
  const [tradeAmount, setTradeAmount] = useState<number>(5);
  const [viewMode, setViewMode] = useState<'price' | 'bonding'>('price');
  const [errorMsg, setErrorMsg] = useState<string>("");

  const t = TRANSLATIONS[lang];

  const currentPrice = selectedHack.ticker;
  const history = selectedHack.priceHistory;

  // Calculate high & low prices
  const prices = history.map(p => p.price);
  const maxPrice = Math.max(...prices, currentPrice);
  const minPrice = Math.min(...prices, currentPrice);

  // Percentage change calculation
  const firstPrice = prices[0] || currentPrice;
  const priceDiff = currentPrice - firstPrice;
  const percentChange = ((priceDiff / firstPrice) * 100).toFixed(1);
  const isUp = priceDiff >= 0;

  // Bonding Curve parameters: P(s) = a * s^2 + b
  const bondA = 0.00005;
  const bondB = 0.1;
  // Calculate emission s directly corresponding to the current state price!
  const currentEmission = Math.round(Math.sqrt(Math.max(0, currentPrice - bondB) / bondA));
  const maxS = 2200;
  const minB = bondB;
  const maxB = bondA * maxS * maxS + bondB;

  const currentBondPrice = bondA * currentEmission * currentEmission + bondB;
  const projectedEmission = Math.min(maxS, currentEmission + tradeAmount);
  const projectedBondPrice = bondA * projectedEmission * projectedEmission + bondB;

  // Buying / Selling Actions
  const handleBuy = () => {
    setErrorMsg("");
    if (tradeAmount <= 0) {
      setErrorMsg(lang === "RU" ? "Укажите положительное число акций" : "Please specify a positive number of shares");
      return;
    }
    const cost = tradeAmount * currentPrice;
    if (cost > balance) {
      if (lang === "RU") {
        setErrorMsg(`Недостаточно средств. Требуется ${(cost).toFixed(2)} IQC, у вас ${balance.toFixed(2)} IQC`);
      } else {
        setErrorMsg(`Insufficient funds. Required ${(cost).toFixed(2)} IQC, you have ${balance.toFixed(2)} IQC`);
      }
      return;
    }
    onTrade(selectedHack.id, 'BUY', tradeAmount);
  };

  const handleSell = () => {
    setErrorMsg("");
    if (tradeAmount <= 0) {
      setErrorMsg(lang === "RU" ? "Укажите положительное число акций" : "Please specify a positive number of shares");
      return;
    }
    if (tradeAmount > selectedHack.sharesOwned) {
      if (lang === "RU") {
        setErrorMsg(`Вы не можете продать больше акций, чем у вас есть (доступно: ${selectedHack.sharesOwned})`);
      } else {
        setErrorMsg(`You cannot sell more shares than you have (available: ${selectedHack.sharesOwned})`);
      }
      return;
    }
    onTrade(selectedHack.id, 'SELL', tradeAmount);
  };

  // Helper to generate cubic bezier curve path through points
  const getBezierPath = (pts: { x: number, y: number }[]) => {
    if (pts.length === 0) return "";
    if (pts.length === 1) return `M ${pts[0].x},${pts[0].y}`;
    
    let d = `M ${pts[0].x},${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const curr = pts[i];
      const next = pts[i + 1];
      const cp1x = curr.x + (next.x - curr.x) / 3;
      const cp1y = curr.y;
      const cp2x = curr.x + 2 * (next.x - curr.x) / 3;
      const cp2y = next.y;
      d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${next.x},${next.y}`;
    }
    return d;
  };

  // SVG Custom Area Chart drawing
  const chartWidth = 500;
  const chartHeight = 160;
  const paddingY = 20;
  const paddingX = 15;

  const pointsCount = history.length;
  const xStep = pointsCount > 1 ? (chartWidth - paddingX * 2) / (pointsCount - 1) : 0;
  
  const minVal = minPrice * 0.95;
  const maxVal = maxPrice * 1.05;
  const valueRange = maxVal - minVal || 1;
  const bottomY = chartHeight - paddingY;

  // Generate price points
  const pricePoints = history.map((point, i) => {
    const x = paddingX + i * xStep;
    const y = chartHeight - paddingY - ((point.price - minVal) / valueRange) * (chartHeight - paddingY * 2);
    return { x, y };
  });

  const priceLinePath = getBezierPath(pricePoints);
  const priceAreaPath = pricePoints.length > 0 ? `${priceLinePath} L ${pricePoints[pricePoints.length - 1].x},${bottomY} L ${pricePoints[0].x},${bottomY} Z` : "";

  // Bonding curve coordinates generator
  const bondPoints: { x: number, y: number }[] = [];
  for (let sVal = 0; sVal <= maxS; sVal += 50) {
    const x = paddingX + (sVal / maxS) * (chartWidth - paddingX * 2);
    const pVal = bondA * sVal * sVal + bondB;
    const y = chartHeight - paddingY - ((pVal - minB) / (maxB - minB || 1)) * (chartHeight - paddingY * 2);
    bondPoints.push({ x, y });
  }

  const bondLinePath = getBezierPath(bondPoints);
  const bondAreaPath = bondPoints.length > 0 ? `${bondLinePath} L ${bondPoints[bondPoints.length - 1].x},${chartHeight - paddingY} L ${bondPoints[0].x},${chartHeight - paddingY} Z` : "";

  // Get single Y for arbitrary S
  const getSingleYForBond = (sVal: number) => {
    const pVal = bondA * sVal * sVal + bondB;
    return chartHeight - paddingY - ((pVal - minB) / (maxB - minB || 1)) * (chartHeight - paddingY * 2);
  };

  const bCurX = paddingX + (currentEmission / maxS) * (chartWidth - paddingX * 2);
  const bCurY = getSingleYForBond(currentEmission);

  const bProjX = paddingX + (projectedEmission / maxS) * (chartWidth - paddingX * 2);
  const bProjY = getSingleYForBond(projectedEmission);

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-3xl p-6 shadow-xl relative z-10">
      {/* Header and Ticker Info */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <span className="text-[10px] font-mono tracking-wider text-indigo-300 bg-white/10 border border-white/10 px-2 py-0.5 rounded uppercase">
            {translateCategory(selectedHack.category, lang)}
          </span>
          <h2 className="font-display font-medium text-white text-lg mt-1.5 truncate max-w-[280px]">
            {getHackTitle(selectedHack, lang)}
          </h2>
          <p className="text-[11px] text-slate-400">
            {lang === "RU" ? "Версия" : "Version"} {selectedHack.version} • {lang === "RU" ? "Автор" : "Author"}: {selectedHack.author}
          </p>
        </div>

        <div className="text-right">
          <span className="text-[9px] font-mono text-slate-400 block uppercase">
            {lang === "RU" ? "Текущая котировка" : "Current Price"}
          </span>
          <span className="font-mono text-xl font-bold text-slate-100 flex items-center justify-end animate-pulse">
            {currentPrice.toFixed(2)}
            <span className="text-[11px] text-slate-400 ml-1 font-normal">IQC</span>
          </span>
          <span className={`inline-flex items-center text-[11px] font-mono font-bold mt-0.5 ${isUp ? 'text-emerald-400' : 'text-rose-455'}`}>
            {isUp ? <ArrowUpRight className="h-3.5 w-3.5 mr-0.5" /> : <ArrowDownRight className="h-3.5 w-3.5 mr-0.5" />}
            {isUp ? "+" : ""}{percentChange}%
          </span>
        </div>
      </div>

      {/* High / Low Quick Stats */}
      <div className="grid grid-cols-3 gap-2 py-2.5 px-3 bg-white/5 rounded-xl border border-white/10 mb-5 text-xs">
        <div>
          <span className="text-slate-400 text-[9px] block uppercase font-mono mb-0.5">
            {lang === "RU" ? "Макс за сутки" : "24h High"}
          </span>
          <span className="font-mono text-slate-200 font-bold">{maxPrice.toFixed(2)} IQC</span>
        </div>
        <div>
          <span className="text-slate-400 text-[9px] block uppercase font-mono mb-0.5">
            {lang === "RU" ? "Мин за сутки" : "24h Low"}
          </span>
          <span className="font-mono text-slate-200 font-bold">{minPrice.toFixed(2)} IQC</span>
        </div>
        <div>
          <span className="text-slate-400 text-[9px] block uppercase font-mono mb-0.5">
            {lang === "RU" ? "Объем сделок" : "Trade Volume"}
          </span>
          <span className="font-mono text-indigo-300 font-bold">{selectedHack.volume} {lang === "RU" ? "ед." : "shs."}</span>
        </div>
      </div>

      {/* Graph and bonding curve mode selection tabs */}
      <div className="flex bg-black/30 p-1 rounded-xl border border-white/5 mb-4">
        <button
          onClick={() => setViewMode('price')}
          className={`flex-1 text-center py-1.5 rounded-lg text-[10px] font-mono tracking-wider transition-all cursor-pointer ${
            viewMode === 'price'
              ? "bg-indigo-500 text-white font-bold"
              : "text-slate-400 hover:text-white"
          }`}
        >
          {lang === "RU" ? "ИСТОРИЯ ЦЕНЫ" : "PRICE CHART"}
        </button>
        <button
          onClick={() => setViewMode('bonding')}
          className={`flex-1 text-center py-1.5 rounded-lg text-[10px] font-mono tracking-wider transition-all cursor-pointer ${
            viewMode === 'bonding'
              ? "bg-indigo-500 text-white font-bold"
              : "text-slate-400 hover:text-white"
          }`}
        >
          {lang === "RU" ? "КРИВАЯ СВЯЗЫВАНИЯ (Quadratic Bonding)" : "BONDING CURVE (Quadratic)"}
        </button>
      </div>

      {/* Price or Bonding Graph */}
      <div className="relative mb-5 rounded-2xl overflow-hidden bg-black/20 p-3 border border-white/5">
        <div className="absolute top-3 left-3 text-[10.5px] font-mono text-slate-400 flex items-center gap-1.5 z-10 selection:bg-transparent">
          <Activity className="w-3.5 h-3.5 text-indigo-300 animate-pulse" /> 
          {viewMode === 'price' 
            ? (lang === "RU" ? "График рыночной стоимости акций" : "Equity Share Market Rates") 
            : `P(s) = ${bondA}·s² + ${bondB.toFixed(1)}`}
        </div>

        {viewMode === 'price' ? (
          pointsCount > 0 ? (
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto mt-4">
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isUp ? "#10b981" : "#c084fc"} stopOpacity="0.25" />
                  <stop offset="100%" stopColor={isUp ? "#10b981" : "#c084fc"} stopOpacity="0.0" />
                </linearGradient>
                <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Grid Background lines */}
              <line x1={paddingX} y1={paddingY} x2={chartWidth - paddingX} y2={paddingY} stroke="rgba(255,255,255,0.03)" strokeDasharray="3,3" />
              <line x1={paddingX} y1={paddingY + (chartHeight - paddingY * 2) * 0.25} x2={chartWidth - paddingX} y2={paddingY + (chartHeight - paddingY * 2) * 0.25} stroke="rgba(255,255,255,0.03)" strokeDasharray="3,3" />
              <line x1={paddingX} y1={paddingY + (chartHeight - paddingY * 2) * 0.5} x2={chartWidth - paddingX} y2={paddingY + (chartHeight - paddingY * 2) * 0.5} stroke="rgba(255,255,255,0.03)" strokeDasharray="3,3" />
              <line x1={paddingX} y1={paddingY + (chartHeight - paddingY * 2) * 0.75} x2={chartWidth - paddingX} y2={paddingY + (chartHeight - paddingY * 2) * 0.75} stroke="rgba(255,255,255,0.03)" strokeDasharray="3,3" />
              <line x1={paddingX} y1={chartHeight - paddingY} x2={chartWidth - paddingX} y2={chartHeight - paddingY} stroke="rgba(255,255,255,0.08)" />

              {priceAreaPath && <path d={priceAreaPath} fill="url(#chartGradient)" />}

              {priceLinePath && (
                <path
                  d={priceLinePath}
                  fill="none"
                  stroke={isUp ? "#10b981" : "#c084fc"}
                  strokeWidth="2.5"
                  filter="url(#neonGlow)"
                />
              )}

              {pricePoints.map((point, index) => {
                const isLast = index === pointsCount - 1;
                return (
                  <g key={index}>
                    {isLast && (
                      <circle cx={point.x} cy={point.y} r="6" fill={isUp ? "#10b981" : "#c084fc"} opacity="0.3" className="animate-ping" style={{ transformOrigin: `${point.x}px ${point.y}px` }} />
                    )}
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={isLast ? "4" : "3.5"}
                      fill={isLast ? (isUp ? "#10b981" : "#c084fc") : "rgba(255,255,255,0.6)"}
                    />
                  </g>
                );
              })}
            </svg>
          ) : (
            <div className="h-[160px] flex items-center justify-center text-xs text-slate-500">
               {lang === "RU" ? "Нет достаточного количества данных" : "Insufficient trading records found"}
            </div>
          )
        ) : (
          /* Render standard Bonding Curve */
          <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto mt-4">
            <defs>
              <linearGradient id="bondGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#818cf8" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
              </linearGradient>
              <filter id="neonGlowBlue" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Grid coordinates */}
            <line x1={paddingX} y1={paddingY} x2={chartWidth - paddingX} y2={paddingY} stroke="rgba(255,255,255,0.03)" strokeDasharray="3,3" />
            <line x1={paddingX} y1={paddingY + (chartHeight - paddingY * 2) * 0.25} x2={chartWidth - paddingX} y2={paddingY + (chartHeight - paddingY * 2) * 0.25} stroke="rgba(255,255,255,0.03)" strokeDasharray="3,3" />
            <line x1={paddingX} y1={paddingY + (chartHeight - paddingY * 2) * 0.5} x2={chartWidth - paddingX} y2={paddingY + (chartHeight - paddingY * 2) * 0.5} stroke="rgba(255,255,255,0.03)" strokeDasharray="3,3" />
            <line x1={paddingX} y1={paddingY + (chartHeight - paddingY * 2) * 0.75} x2={chartWidth - paddingX} y2={paddingY + (chartHeight - paddingY * 2) * 0.75} stroke="rgba(255,255,255,0.03)" strokeDasharray="3,3" />
            <line x1={paddingX} y1={chartHeight - paddingY} x2={chartWidth - paddingX} y2={chartHeight - paddingY} stroke="rgba(255,255,255,0.08)" />

            {/* Filled area */}
            {bondAreaPath && <path d={bondAreaPath} fill="url(#bondGrad)" />}

            {/* Core curve */}
            {bondLinePath && (
              <path
                d={bondLinePath}
                fill="none"
                stroke="#6366f1"
                strokeWidth="3"
                filter="url(#neonGlowBlue)"
              />
            )}

            {/* Current Position spot indicator */}
            <g>
              <circle cx={bCurX} cy={bCurY} r="7" fill="#6366f1" opacity="0.3" className="animate-ping" style={{ transformOrigin: `${bCurX}px ${bCurY}px` }} />
              <line x1={bCurX} y1={bCurY} x2={bCurX} y2={chartHeight - paddingY} stroke="#10b981" strokeWidth="1.2" strokeDasharray="2,2" />
              <line x1={paddingX} y1={bCurY} x2={bCurX} y2={bCurY} stroke="#10b981" strokeWidth="1.2" strokeDasharray="2,2" />
              <circle cx={bCurX} cy={bCurY} r="5" fill="#10b981" />
            </g>

            {/* Projected position on Buy sliders if tradeAmount > 0 and projection differs */}
            {projectedEmission !== currentEmission && (
              <g>
                <circle cx={bProjX} cy={bProjY} r="7" fill="#ec4899" opacity="0.3" className="animate-pulse" style={{ transformOrigin: `${bProjX}px ${bProjY}px` }} />
                <line x1={bProjX} y1={bProjY} x2={bProjX} y2={chartHeight - paddingY} stroke="#ec4899" strokeWidth="1.2" strokeDasharray="2,2" />
                <line x1={paddingX} y1={bProjY} x2={bProjX} y2={bProjY} stroke="#ec4899" strokeWidth="1.2" strokeDasharray="2,2" />
                <circle cx={bProjX} cy={bProjY} r="5" fill="#ec4899" />
              </g>
            )}
          </svg>
        )}

        <div className="flex justify-between items-center px-1 text-[9px] font-mono text-slate-500 border-t border-white/5 pt-1.5 mt-1.5 selection:bg-transparent">
          {viewMode === 'price' ? (
            <>
              <span>{history[0]?.time || "00:00"}</span>
              <span>{lang === "RU" ? "Среднее взвешенное" : "Weighted average"}</span>
              <span>{history[pointsCount - 1]?.time || "23:59"}</span>
            </>
          ) : (
            <>
              <span>s = 0 ({lang === "RU" ? "акций" : "shares"})</span>
              <span>{lang === "RU" ? "Текущая эмиссия" : "Current supply"}: s = {currentEmission}</span>
              <span>s = {maxS} ({lang === "RU" ? "Макс" : "Max"})</span>
            </>
          )}
        </div>
      </div>

      {/* Advanced math-led division pool payout details */}
      {viewMode === 'bonding' && (
        <div className="p-3 bg-gradient-to-r from-indigo-500/10 to-violet-500/10 border border-indigo-500/20 rounded-2xl flex flex-col space-y-2.5 mb-5 animate-fadeIn">
          <div className="flex justify-between items-center text-[10.5px] font-mono">
            <span className="text-slate-400">{lang === "RU" ? "Текущая эмиссия (s):" : "Current emission (s):"}</span>
            <span className="text-white font-bold">{currentEmission} {lang === "RU" ? "акций" : "shares"}</span>
          </div>
          <div className="flex justify-between items-center text-[10.5px] font-mono">
            <span className="text-slate-400">{lang === "RU" ? "Проецируемая после сделки:" : "Projected after trade:"}</span>
            <span className="text-pink-400 font-bold">{projectedEmission} {lang === "RU" ? "акций" : "shares"}</span>
          </div>
          <div className="flex justify-between items-center text-[10.5px] font-mono">
            <span className="text-slate-400">{lang === "RU" ? "Курс на кривой (P(s)):" : "Bond rate (P(s)):"}</span>
            <span className="text-amber-400 font-bold">{currentBondPrice.toFixed(2)} IQC</span>
          </div>
          
          <div className="border-t border-white/5 my-0.5" />
          
          <span className="text-[9px] font-mono text-slate-450 uppercase tracking-wider block">
            {lang === "RU" ? "Дивидендный Сплит Сделки" : "Fee Split Distribution"} ({ (tradeAmount * currentPrice).toFixed(1) } IQC):
          </span>
          <div className="grid grid-cols-3 gap-2 text-center text-[9.5px] font-mono">
            <div className="p-1.5 bg-black/40 rounded-xl border border-white/5">
              <span className="text-slate-500 block">{lang === "RU" ? "Автор" : "Author"} (50%)</span>
              <strong className="text-emerald-300 font-bold">{((tradeAmount * currentPrice) * 0.5).toFixed(1)} IQC</strong>
            </div>
            <div className="p-1.5 bg-black/40 rounded-xl border border-white/5">
              <span className="text-slate-500 block">{lang === "RU" ? "Тестеры" : "Testers"} (20%)</span>
              <strong className="text-indigo-400 font-bold">{((tradeAmount * currentPrice) * 0.2).toFixed(1)} IQC</strong>
            </div>
            <div className="p-1.5 bg-black/40 rounded-xl border border-white/5">
              <span className="text-slate-500 block">{lang === "RU" ? "Инвесторы" : "Backers"} (30%)</span>
              <strong className="text-amber-300 font-bold">{((tradeAmount * currentPrice) * 0.3).toFixed(1)} IQC</strong>
            </div>
          </div>
        </div>
      )}

      {/* Trading Engine Form */}
      <div className="space-y-4">
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-400 font-medium">{lang === "RU" ? "Ваш актив этого хака:" : "Your holdings of this hack:"}</span>
          <span className="font-mono text-indigo-300 font-bold bg-white/5 border border-white/10 px-2 py-0.5 rounded">
            {selectedHack.sharesOwned} {lang === "RU" ? "акций" : "shares"} (<span className="text-slate-400">{lang === "RU" ? "ценность:" : "value:"}</span> {(selectedHack.sharesOwned * currentPrice).toFixed(2)} IQC)
          </span>
        </div>

        <div className="flex items-center space-x-2 bg-white/5 p-1.5 rounded-xl border border-white/10">
          <div className="flex-1 px-2.5">
            <span className="text-slate-400 text-[10px] block font-mono uppercase">{lang === "RU" ? "Количество акций" : "Number of shares"}</span>
            <input
              type="number"
              min="1"
              max="1000"
              className="bg-transparent text-white font-mono font-bold text-sm outline-none w-full py-0.5"
              value={tradeAmount}
              onChange={(e) => setTradeAmount(Math.max(1, parseInt(e.target.value) || 1))}
            />
          </div>

          <div className="flex space-x-1">
            <button
              onClick={() => setTradeAmount(5)}
              className="px-2.5 py-1.5 bg-white/5 border border-white/10 rounded-lg text-slate-300 text-[10px] font-mono hover:text-white cursor-pointer transition-all"
            >
              5
            </button>
            <button
              onClick={() => setTradeAmount(10)}
              className="px-2.5 py-1.5 bg-white/5 border border-white/10 rounded-lg text-slate-300 text-[10px] font-mono hover:text-white cursor-pointer transition-all"
            >
              10
            </button>
            <button
              onClick={() => {
                if (selectedHack.sharesOwned > 0) setTradeAmount(selectedHack.sharesOwned);
              }}
              className="px-2.5 py-1.5 bg-white/5 border border-white/10 rounded-lg text-indigo-300 text-[10px] font-mono hover:text-white cursor-pointer transition-all"
            >
              {lang === "RU" ? "Макс" : "Max"}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 animate-bounce">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          {/* Buy Button */}
          <button
            onClick={handleBuy}
            className="flex items-center justify-center space-x-2 py-3 bg-indigo-500 hover:bg-indigo-400 active:scale-95 text-white font-semibold text-xs rounded-xl shadow-lg shadow-indigo-500/20 border border-white/10 transition-all cursor-pointer uppercase"
          >
            <span>{lang === "RU" ? "КУПИТЬ АКЦИИ" : "BUY SHARES"}</span>
            <span className="font-mono text-[10px] opacity-90">({(tradeAmount * currentPrice).toFixed(2)} IQC)</span>
          </button>

          {/* Sell Button */}
          <button
            disabled={selectedHack.sharesOwned === 0}
            onClick={handleSell}
            className={`flex items-center justify-center space-x-2 py-3 rounded-xl border transition-all cursor-pointer uppercase ${
              selectedHack.sharesOwned > 0
                ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10 hover:text-white active:scale-95 shadow-md"
                : "bg-white/5 border-white/5 text-slate-600 cursor-not-allowed opacity-50"
            } font-semibold text-xs`}
          >
            <span>{lang === "RU" ? "ПРОДАТЬ" : "SELL SHARES"}</span>
            {selectedHack.sharesOwned > 0 && (
              <span className="font-mono text-[10px] opacity-85">({(tradeAmount * currentPrice).toFixed(2)} IQC)</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
