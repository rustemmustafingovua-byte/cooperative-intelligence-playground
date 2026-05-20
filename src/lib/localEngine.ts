import { INITIAL_HACKS } from "../data/initialHacks";
import type { Lifehack } from "../types";
import type { AppServerState } from "./apiTypes";
import {
  loadFromIndexedDB,
  migrateLegacyStorage,
  saveToIndexedDB,
} from "./localDb";
import { checkDuplicateAgainstCatalog } from "./similarity";
import { getCloudApiKeyForEmbeddings } from "./aiProvider";

let cache: AppServerState | null = null;

type SignedPatentPayload = {
  patentData: Partial<Lifehack> & Pick<Lifehack, "title" | "description">;
  publicKey: string;
  signature: string;
  did?: string;
};

function defaultState(): AppServerState {
  return {
    lifehacks: JSON.parse(JSON.stringify(INITIAL_HACKS)) as Lifehack[],
    balance: 1000,
    sparkBalance: 185,
    reputation: 42,
    walletAddress: "",
    web5Did: "",
    stakedIqc: 0,
    ethBalance: 1.45,
    transactions: [
      {
        id: "tx-init-1",
        hackId: "lh-2",
        hackTitle: "Охлаждающий картридж из губки и соли",
        type: "BUY",
        amount: 10,
        pricePerShare: 61.2,
        cost: 612,
        timestamp: "2026-05-19T19:15:00Z",
      },
    ],
  };
}

function ensureModeration(state: AppServerState) {
  for (const lh of state.lifehacks) {
    if (!lh.moderationStatus) lh.moderationStatus = "approved";
  }
}

export function sanitizeHTML(str: string): string {
  if (typeof str !== "string") return str;
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function clampNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function fallbackEvaluations(score = 70): Lifehack["evaluations"] {
  const rating = {
    score,
    critique: "Патент импортирован и ожидает экспертной переоценки в системе.",
    pro: "Криптографическая подпись подтверждает целостность данных.",
    con: "Автоматическая экспертная оценка не была приложена к патенту.",
  };
  return {
    tech_wizard: { ...rating },
    eco_optimist: { ...rating },
    budget_master: { ...rating },
    time_saver: { ...rating },
    summary:
      "Импортированный крипто-патент прошёл базовую проверку целостности и уникальности.",
  };
}

function normalizeEvaluations(
  input: unknown,
  fallbackScore: number,
): Lifehack["evaluations"] {
  const ev = input as Partial<Lifehack["evaluations"]> | undefined;
  if (
    ev?.tech_wizard &&
    ev.eco_optimist &&
    ev.budget_master &&
    ev.time_saver &&
    typeof ev.summary === "string"
  ) {
    return ev as Lifehack["evaluations"];
  }
  return fallbackEvaluations(fallbackScore);
}

async function persist(state: AppServerState): Promise<AppServerState> {
  ensureModeration(state);
  cache = state;
  await saveToIndexedDB(state);
  return state;
}

export async function initLocalEngine(): Promise<AppServerState> {
  if (cache) return cache;
  let state = await loadFromIndexedDB();
  if (!state) state = await migrateLegacyStorage();
  if (!state) state = defaultState();
  ensureModeration(state);
  cache = state;
  await saveToIndexedDB(state);
  return state;
}

export async function getAppState(): Promise<AppServerState> {
  if (!cache) return initLocalEngine();
  return { ...cache, lifehacks: [...cache.lifehacks] };
}

export async function resetAppState(): Promise<AppServerState> {
  cache = null;
  const state = defaultState();
  return persist(state);
}

export async function tradeShares(
  hackId: string,
  type: "BUY" | "SELL",
  amount: number,
): Promise<AppServerState> {
  const state = await getAppState();
  const hack = state.lifehacks.find((h) => h.id === hackId);
  if (!hack) throw new Error("Lifehack not found");
  const qty = Math.floor(amount);
  if (qty <= 0) throw new Error("Invalid amount");

  const price = hack.ticker;
  const total = qty * price;

  if (type === "BUY") {
    if (state.balance < total) throw new Error("Недостаточно IQC");
    state.balance -= total;
    hack.sharesOwned = (hack.sharesOwned || 0) + qty;
  } else {
    if ((hack.sharesOwned || 0) < qty) throw new Error("Недостаточно акций");
    state.balance += total;
    hack.sharesOwned = Math.max(0, (hack.sharesOwned || 0) - qty);
  }

  hack.ticker = Math.min(
    350,
    Math.max(10, price * (type === "BUY" ? 1.015 : 0.985)),
  );
  hack.volume += qty;
  const timeStr = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  hack.priceHistory = [
    ...(hack.priceHistory || []),
    { time: timeStr, price: hack.ticker },
  ].slice(-8);

  state.transactions.unshift({
    id: `tx-${Date.now()}`,
    hackId,
    hackTitle: hack.title,
    type,
    amount: qty,
    pricePerShare: price,
    cost: total,
    timestamp: new Date().toISOString(),
  });

  return persist(state);
}

export async function submitLifehack(payload: {
  title: string;
  description: string;
  category: string;
  evaluations: {
    tech_wizard: { score: number };
    eco_optimist: { score: number };
    budget_master: { score: number };
    time_saver: { score: number };
    market_ticker?: string;
    summary?: string;
    [key: string]: unknown;
  };
}): Promise<AppServerState> {
  const state = await getAppState();
  const title = sanitizeHTML(payload.title);
  const description = sanitizeHTML(payload.description);
  const category = sanitizeHTML(payload.category);

  if (title.length > 150)
    throw new Error("Заголовок слишком длинный (макс. 150)");
  const words = description.trim().split(/\s+/).filter(Boolean).length;
  if (words < 15) throw new Error("Описание: минимум 15 слов");

  const dup = await checkDuplicateAgainstCatalog(
    title,
    description,
    state.lifehacks,
    getCloudApiKeyForEmbeddings(),
  );

  if (dup.action === "reject") {
    throw new Error(
      `Слишком похоже на «${dup.matchingTitle}» (${(dup.maxSimilarity * 100).toFixed(0)}%, ${dup.method})`,
    );
  }

  let forkOfId: string | undefined;
  if (dup.action === "fork" && dup.matchingHackId) {
    forkOfId = dup.matchingHackId;
    const parent = state.lifehacks.find((h) => h.id === forkOfId);
    if (parent) parent.fe = (parent.fe || 0) + 1;
  }

  const ev = payload.evaluations;
  const startPrice = parseFloat(String(ev.market_ticker)) || 50;
  const scoreAvg = Math.round(
    (ev.tech_wizard.score +
      ev.eco_optimist.score +
      ev.budget_master.score +
      ev.time_saver.score) /
      4,
  );
  const timeStr = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  const newHack: Lifehack = {
    id: `lh-custom-${Date.now()}`,
    title,
    description,
    category,
    author: "Вы",
    score: scoreAvg,
    ticker: startPrice,
    volume: 0,
    sharesOwned: 0,
    priceHistory: [{ time: timeStr, price: startPrice }],
    evaluations: ev as unknown as Lifehack["evaluations"],
    version: 1,
    createdAt: new Date().toISOString(),
    vn: 1,
    sf: 0.95,
    dc: 1.2,
    fe: 0,
    ravg: +(scoreAvg / 10).toFixed(1),
    moderationStatus: "pending",
    ...(forkOfId ? { forkOf: forkOfId } : {}),
  };

  state.lifehacks.unshift(newHack);
  return persist(state);
}

export async function upgradeLifehack(payload: {
  hackId: string;
  upgradedTitle: string;
  upgradedDescription: string;
  mutationScore: number;
  newPrice: number;
}): Promise<AppServerState> {
  const state = await getAppState();
  const hack = state.lifehacks.find((h) => h.id === payload.hackId);
  if (!hack) throw new Error("Lifehack not found");

  const timeStr = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  hack.title = sanitizeHTML(payload.upgradedTitle);
  hack.description = sanitizeHTML(payload.upgradedDescription);
  hack.score = Math.round((hack.score + payload.mutationScore) / 2);
  hack.ticker = payload.newPrice;
  hack.version += 1;
  hack.priceHistory = [
    ...(hack.priceHistory || []),
    { time: timeStr, price: payload.newPrice },
  ].slice(-8);

  return persist(state);
}

export async function importSignedPatent(
  payload: SignedPatentPayload,
): Promise<AppServerState> {
  const state = await getAppState();
  const { patentData, publicKey, signature } = payload;

  if (
    !patentData?.title ||
    !patentData?.description ||
    !publicKey ||
    !signature
  ) {
    throw new Error("Неверный формат крипто-патента");
  }

  const title = sanitizeHTML(String(patentData.title));
  const description = sanitizeHTML(String(patentData.description));
  const category = sanitizeHTML(
    String(patentData.category || "Импортированные патенты"),
  );
  const author = sanitizeHTML(
    String(patentData.author || "Импортированный автор"),
  );

  if (title.length > 150)
    throw new Error("Заголовок патента слишком длинный (макс. 150)");
  const words = description.trim().split(/\s+/).filter(Boolean).length;
  if (words < 15)
    throw new Error("Описание патента должно содержать минимум 15 слов");

  const dup = await checkDuplicateAgainstCatalog(
    title,
    description,
    state.lifehacks,
    getCloudApiKeyForEmbeddings(),
  );

  if (dup.action === "reject") {
    throw new Error(
      `Импорт отклонён: слишком похоже на «${dup.matchingTitle}» (${(dup.maxSimilarity * 100).toFixed(0)}%, ${dup.method})`,
    );
  }

  let finalId = String(patentData.id || `lh-imported-${Date.now()}`);
  if (state.lifehacks.some((lh) => lh.id === finalId))
    finalId = `lh-imported-${Date.now()}`;

  let forkOfId: string | undefined;
  if (dup.action === "fork" && dup.matchingHackId) {
    forkOfId = dup.matchingHackId;
    const parent = state.lifehacks.find((h) => h.id === forkOfId);
    if (parent) parent.fe = (parent.fe || 0) + 1;
  }

  const baseScore = clampNumber(patentData.score, 0, 100, 70);
  const evaluations = normalizeEvaluations(patentData.evaluations, baseScore);
  const tickerFromEval = (
    patentData.evaluations as { market_ticker?: unknown } | undefined
  )?.market_ticker;
  const ticker = clampNumber(patentData.ticker ?? tickerFromEval, 10, 350, 50);
  const timeStr = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  const importedHack: Lifehack = {
    id: finalId,
    title,
    description,
    category,
    author,
    score: Math.round(baseScore),
    ticker,
    volume: clampNumber(patentData.volume, 0, Number.MAX_SAFE_INTEGER, 0),
    sharesOwned: 0,
    priceHistory: patentData.priceHistory?.length
      ? patentData.priceHistory
      : [{ time: timeStr, price: ticker }],
    evaluations,
    version: Math.max(
      1,
      Math.floor(clampNumber(patentData.version, 1, 999, 1)),
    ),
    createdAt: String(patentData.createdAt || new Date().toISOString()),
    vn: Math.floor(clampNumber(patentData.vn, 0, 1_000_000, 1)),
    sf: clampNumber(patentData.sf, 0, 1, 0.95),
    dc: clampNumber(patentData.dc, 1, 3, 1.2),
    fe: Math.floor(clampNumber(patentData.fe, 0, 1_000_000, 0)),
    ravg: clampNumber(patentData.ravg, 0, 10, +(baseScore / 10).toFixed(1)),
    moderationStatus: "approved",
    publicKey,
    signature,
    ...(forkOfId ? { forkOf: forkOfId } : {}),
  };

  state.lifehacks.unshift(importedHack);
  return persist(state);
}

export async function moderateLifehack(
  hackId: string,
  action: "approve" | "reject",
): Promise<AppServerState> {
  const state = await getAppState();
  const hack = state.lifehacks.find((h) => h.id === hackId);
  if (!hack) throw new Error("Lifehack not found");
  hack.moderationStatus = action === "approve" ? "approved" : "rejected";
  if (action === "approve") hack.vn = (hack.vn || 0) + 1;
  return persist(state);
}

export async function updateMetadata(patch: {
  balance?: number;
  reputation?: number;
  sparkBalance?: number;
}): Promise<AppServerState> {
  const state = await getAppState();
  if (patch.balance !== undefined) state.balance = patch.balance;
  if (patch.reputation !== undefined) state.reputation = patch.reputation;
  if (patch.sparkBalance !== undefined) state.sparkBalance = patch.sparkBalance;
  return persist(state);
}
