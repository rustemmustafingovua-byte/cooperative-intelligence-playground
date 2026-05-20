import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { INITIAL_HACKS } from "./src/data/initialHacks";
import { checkDuplicateAgainstCatalog } from "./src/lib/similarity.ts";

import crypto from "crypto";

function ensureModerationFlags(state: {
  lifehacks: Array<{ moderationStatus?: string }>;
}) {
  for (const lh of state.lifehacks) {
    if (!lh.moderationStatus) lh.moderationStatus = "approved";
  }
}

dotenv.config();

const app = express();
app.set("trust proxy", 1);

// Secure HTTP Headers Middleware
app.use((req, res, next) => {
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' ws: wss: http: https:;",
  );
  next();
});

app.use(express.json({ limit: "10mb" }));

// HTML Sanitizer for XSS prevention
function sanitizeHTML(str: string): string {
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

function fallbackEvaluations(score = 70) {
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
      "Импортированный крипто-патент прошёл проверку целостности и уникальности.",
  };
}

function normalizeEvaluations(input: any, fallbackScore: number) {
  if (
    input?.tech_wizard &&
    input?.eco_optimist &&
    input?.budget_master &&
    input?.time_saver &&
    typeof input?.summary === "string"
  ) {
    return input;
  }
  return fallbackEvaluations(fallbackScore);
}

// In-memory rate limiting middleware
const ipRateLimitRegistry = new Map<
  string,
  { count: number; resetTime: number }
>();
function rateLimitMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
) {
  const ip =
    (req.headers["x-forwarded-for"] as string) ||
    req.socket.remoteAddress ||
    "unknown";
  const now = Date.now();
  const limitWindowMs = 60 * 1000; // 1 minute
  const maxRequests = 20; // 20 requests per minute max

  let entry = ipRateLimitRegistry.get(ip);
  if (!entry || now > entry.resetTime) {
    entry = { count: 1, resetTime: now + limitWindowMs };
    ipRateLimitRegistry.set(ip, entry);
    return next();
  }

  if (entry.count >= maxRequests) {
    return res.status(429).json({
      error: "Rate limit exceeded. Please wait a minute and try again.",
    });
  }

  entry.count++;
  next();
}

app.use("/api/gemini", rateLimitMiddleware);

const PORT = Number(process.env.PORT || 3000);

// Lazy initialization of Gemini API Client to prevent crashes on startup if key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn(
        "WARNING: GEMINI_API_KEY is not defined. Features using Gemini AI will fall back to simulation.",
      );
    }
    aiClient = new GoogleGenAI({
      apiKey: key || "MOCK_KEY",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// ----------------- MOCK DATA FALLBACKS -----------------
const mockEvaluate = (title: string, desc: string) => ({
  tech_wizard: {
    score: Math.floor(65 + Math.random() * 30),
    critique: `Лайфхак «${title}» — интересная идея! Оцифровка данного процесса с помощью Telegram-бота или простого датчика движения ускорит работу в разы. Очистка контактов и применение термоклея улучшат конструкцию.`,
    pro: "Высокая применимость в бытовой автоматизации.",
    con: "Требует базовых навыков пайки или работы с софтом.",
  },
  eco_optimist: {
    score: Math.floor(70 + Math.random() * 25),
    critique:
      "Прекрасный пример повторного использования материалов! Вместо покупки новой пластиковой тары мы даем вещам вторую жизнь. Это снижает углеродный след.",
    pro: "Однозначное снижение пластиковых отходов.",
    con: "Используются не всегда экологичные виды клея/изоленты.",
  },
  budget_master: {
    score: Math.floor(75 + Math.random() * 20),
    critique:
      "Экономия потрясающая! Затраты близки к нулю. Мы экономим покупку дорогого аналога ценой в 1500 рублей, используя копеечные подручные средства.",
    pro: "Нулевой бюджет для реализации.",
    con: "Самодельная конструкция может служить чуть меньше заводской.",
  },
  time_saver: {
    score: Math.floor(60 + Math.random() * 35),
    critique:
      "Экономит до 15 минут в день за счет оптимизации рутинного движения. Но первоначальная настройка и сборка займет около получаса.",
    pro: "Устраняет раздражающую мелкую рутину.",
    con: "Долгая подготовка к запуску.",
  },
  summary: `Лайфхак «${title}» признан эффективным решением. Наиболее сильная сторона — экономическая выгода. ИИ-агенты рекомендуют его к внедрению в повседневный обиход с небольшими техническими доработками.`,
  market_ticker: (50 + Math.random() * 50).toFixed(2),
});

const mockBrainstorm = (title: string, baseDesc: string, message: string) => ({
  dialogue: [
    {
      agent: "БюджетОптима",
      text: `Коллеги, для решения задачи "${message}" мы обязаны снизить себестоимость до абсолютного минимума! Я предлагаю использовать старые пластиковые бутылки вместо покупных крепежей.`,
    },
    {
      agent: "БытТек",
      text: "Отличная мысль! И если мы добавим к этой копеечной конструкции QR-код со ссылкой на инструкцию или простейшую RFID-метку, то превратим обычный предмет в часть умного дома!",
    },
    {
      agent: "ЭкоСбережение",
      text: "Да, и это полностью вписывается в концепцию циклической экономики! Никаких свалок — только разумное повторное использование.",
    },
    {
      agent: "ТаймХакер",
      text: "Согласен. Если разместить эту конструкцию прямо на уровне глаз у входа, мы сократим время поиска ключей или нужных вещей до 2 секунд. Это гениальная оптимизация!",
    },
  ],
  upgradedTitle: `Супер-модифицированный: ${title}`,
  upgradedDescription: `${baseDesc}\n\n[УЛУЧШЕНИЕ ОТ АГЕНТОВ]:\n1. Используем переработанное вторсырье для полной экологичности и нулевых затрат.\n2. Интегрируем систему цветовой маркировки или QR-код для моментальной навигации и экономии времени до 90%.\n3. Повышаем долговечность модульным креплением.`,
  innovationScore: Math.floor(80 + Math.random() * 20),
  newValue: Math.floor(120 + Math.random() * 100),
});

// ----------------- API ENDPOINTS -----------------

const DB_PATH =
  process.env.DATA_FILE_PATH || path.join(process.cwd(), "database.json");

function loadState() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, "utf8");
      const parsed = JSON.parse(data);
      // Ensure new properties exist
      if (parsed.walletAddress === undefined) parsed.walletAddress = "";
      if (parsed.web5Did === undefined) parsed.web5Did = "";
      if (parsed.stakedIqc === undefined) parsed.stakedIqc = 0;
      if (parsed.ethBalance === undefined) parsed.ethBalance = 1.45;
      if (parsed.walletPublicKeys === undefined) parsed.walletPublicKeys = {};
      if (parsed.walletNonces === undefined) parsed.walletNonces = {};
      return parsed;
    }
  } catch (err) {
    console.error(
      "Failed to load db from disk, falling back to initial data:",
      err,
    );
  }
  return {
    lifehacks: JSON.parse(JSON.stringify(INITIAL_HACKS)),
    balance: 1000.0,
    sparkBalance: 185,
    reputation: 42,
    walletAddress: "",
    web5Did: "",
    stakedIqc: 0,
    ethBalance: 1.45,
    walletPublicKeys: {} as Record<string, string>,
    walletNonces: {} as Record<string, number>,
    transactions: [
      {
        id: "tx-init-1",
        hackId: "lh-2",
        hackTitle: "Охлаждающий картридж из губки и соли",
        type: "BUY" as const,
        amount: 10,
        pricePerShare: 61.2,
        cost: 612.0,
        timestamp: "2026-05-19T19:15:00Z",
      },
      {
        id: "tx-init-2",
        hackId: "lh-3",
        hackTitle: "Капельный автополив через нитяной жгут",
        type: "BUY" as const,
        amount: 5,
        pricePerShare: 82.0,
        cost: 410.0,
        timestamp: "2026-05-19T20:10:00Z",
      },
    ],
  };
}

let serverState = loadState();
ensureModerationFlags(serverState);

function saveState() {
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(serverState, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing persistent db state to disk:", err);
  }
}

// GET current sync state
app.get("/api/state", (req, res) => {
  res.json(serverState);
});

// POST reset state back to default parameters
app.post("/api/state/reset", (req, res) => {
  serverState = {
    lifehacks: JSON.parse(JSON.stringify(INITIAL_HACKS)),
    balance: 1000.0,
    sparkBalance: 185,
    reputation: 42,
    walletAddress: "",
    web5Did: "",
    stakedIqc: 0,
    ethBalance: 1.45,
    walletPublicKeys: {},
    walletNonces: {},
    transactions: [
      {
        id: "tx-init-1",
        hackId: "lh-2",
        hackTitle: "Охлаждающий картридж из губки и соли",
        type: "BUY" as const,
        amount: 10,
        pricePerShare: 61.2,
        cost: 612.0,
        timestamp: "2026-05-19T19:15:00Z",
      },
      {
        id: "tx-init-2",
        hackId: "lh-3",
        hackTitle: "Капельный автополив через нитяной жгут",
        type: "BUY" as const,
        amount: 5,
        pricePerShare: 82.0,
        cost: 410.0,
        timestamp: "2026-05-19T20:10:00Z",
      },
    ],
  };
  saveState();
  res.json(serverState);
});

// ECDSA verification helper
function verifySignature(
  publicKeyPem: string,
  payloadStr: string,
  signatureHex: string,
): boolean {
  try {
    const verifier = crypto.createVerify("SHA256");
    verifier.update(payloadStr);
    verifier.end();
    return verifier.verify(
      { key: publicKeyPem, dsaEncoding: "ieee-p1363" },
      Buffer.from(signatureHex, "hex"),
    );
  } catch (err) {
    console.error("verifySignature error:", err);
    return false;
  }
}

// GET current nonce for a wallet address
app.get("/api/wallet/nonce/:address", (req, res) => {
  const { address } = req.params;
  const lowercaseAddr = address.toLowerCase();
  const currentNonce = serverState.walletNonces[lowercaseAddr] || 0;
  res.json({ nonce: currentNonce });
});

// POST register user public key for Web5 ECDSA
app.post("/api/wallet/register-key", (req, res) => {
  const { walletAddress, publicKeyPem } = req.body;
  if (!walletAddress || !publicKeyPem) {
    return res
      .status(400)
      .json({ error: "Missing walletAddress or publicKeyPem" });
  }
  const lowercaseAddr = walletAddress.toLowerCase();
  serverState.walletPublicKeys[lowercaseAddr] = publicKeyPem;
  if (serverState.walletNonces[lowercaseAddr] === undefined) {
    serverState.walletNonces[lowercaseAddr] = 0;
  }
  saveState();
  res.json({ success: true, nonce: serverState.walletNonces[lowercaseAddr] });
});

// POST cryptographically signed wallet transaction (Deposit / Withdraw / Stake / Unstake)
app.post("/api/wallet/transact", (req, res) => {
  const { walletAddress, payload, signatureHex } = req.body;

  if (!walletAddress || !payload || !signatureHex) {
    return res.status(400).json({ error: "Missing transaction parameters" });
  }

  const lowercaseAddr = walletAddress.toLowerCase();
  const publicKeyPem = serverState.walletPublicKeys[lowercaseAddr];
  if (!publicKeyPem) {
    return res
      .status(400)
      .json({ error: "No public key registered for this wallet address" });
  }

  // Parse transaction payload
  let txData: {
    type: string;
    amount: number;
    nonce: number;
    timestamp: string;
  };
  try {
    txData = typeof payload === "string" ? JSON.parse(payload) : payload;
  } catch (e) {
    return res.status(400).json({ error: "Invalid payload format" });
  }

  const { type, amount, nonce } = txData;
  if (amount <= 0 || isNaN(amount)) {
    return res.status(400).json({ error: "Invalid transaction amount" });
  }

  // Nonce validation (Replay Protection)
  const expectedNonce = serverState.walletNonces[lowercaseAddr] || 0;
  if (nonce !== expectedNonce) {
    return res.status(403).json({
      error: `Invalid nonce. Expected: ${expectedNonce}, received: ${nonce}`,
    });
  }

  // Verify Signature
  const payloadStr =
    typeof payload === "string" ? payload : JSON.stringify(payload);
  const isValid = verifySignature(publicKeyPem, payloadStr, signatureHex);
  if (!isValid) {
    return res
      .status(403)
      .json({ error: "Cryptographic signature verification failed" });
  }

  // Execute State Mutation based on transaction type
  const RATE_ETH_IQC = 1000;
  const gasFee = 0.0012; // Standard Medium gas fee simulator

  if (type === "deposit") {
    const ethCost = amount / RATE_ETH_IQC;
    if (serverState.ethBalance < ethCost + gasFee) {
      return res
        .status(400)
        .json({ error: "Insufficient ETH balance on server state" });
    }
    serverState.ethBalance -= ethCost + gasFee;
    serverState.balance += amount;

    // Log Transaction
    serverState.transactions.unshift({
      id: `tx-${Date.now()}`,
      hackId: "web3-deposit",
      hackTitle: "Депозит через смарт-контракт",
      type: "BUY",
      amount: amount,
      pricePerShare: RATE_ETH_IQC,
      cost: amount,
      trader: "Web3 Bridge",
      timestamp: new Date().toISOString(),
    });
  } else if (type === "withdraw") {
    if (serverState.balance < amount) {
      return res
        .status(400)
        .json({ error: "Insufficient IQC balance for withdrawal" });
    }
    const ethReceive = amount / RATE_ETH_IQC;
    serverState.ethBalance += ethReceive - gasFee;
    serverState.balance -= amount;

    // Log Transaction
    serverState.transactions.unshift({
      id: `tx-${Date.now()}`,
      hackId: "web3-withdraw",
      hackTitle: "Вывод на криптокошелек",
      type: "SELL",
      amount: amount,
      pricePerShare: RATE_ETH_IQC,
      cost: amount,
      trader: "Web3 Vault",
      timestamp: new Date().toISOString(),
    });
  } else if (type === "stake") {
    if (serverState.balance < amount) {
      return res
        .status(400)
        .json({ error: "Insufficient IQC balance to stake" });
    }
    serverState.balance -= amount;
    serverState.stakedIqc += amount;
    serverState.sparkBalance += Math.floor(amount * 0.1); // 10% Spark award
  } else if (type === "unstake") {
    if (serverState.stakedIqc < amount) {
      return res
        .status(400)
        .json({ error: "Insufficient staked balance to unstake" });
    }
    serverState.stakedIqc -= amount;
    serverState.balance += amount;
  } else {
    return res.status(400).json({ error: "Unsupported transaction type" });
  }

  // Increment Nonce
  serverState.walletNonces[lowercaseAddr] = expectedNonce + 1;
  saveState();

  res.json({
    success: true,
    nonce: serverState.walletNonces[lowercaseAddr],
    state: serverState,
  });
});

// POST wallet / credentials and staking update endpoint
app.post("/api/wallet/update", (req, res) => {
  const {
    walletAddress,
    web5Did,
    stakedIqc,
    ethBalance,
    balance,
    sparkBalance,
    transactions,
  } = req.body;
  if (walletAddress !== undefined) serverState.walletAddress = walletAddress;
  if (web5Did !== undefined) serverState.web5Did = web5Did;
  if (stakedIqc !== undefined) serverState.stakedIqc = stakedIqc;
  if (ethBalance !== undefined) serverState.ethBalance = ethBalance;
  if (balance !== undefined) serverState.balance = balance;
  if (sparkBalance !== undefined) serverState.sparkBalance = sparkBalance;
  if (transactions !== undefined) serverState.transactions = transactions;
  saveState();
  res.json({ success: true, state: serverState });
});

// POST trade action with optional cryptographic signature (required when wallet connected)
app.post("/api/trade", (req, res) => {
  const { hackId, type, amount, walletAddress, signatureHex, payload } =
    req.body;
  if (!hackId || !type || !amount) {
    return res
      .status(400)
      .json({ error: "Missing required trading parameters" });
  }

  const hack = serverState.lifehacks.find((lh: any) => lh.id === hackId);
  if (!hack) {
    return res.status(404).json({ error: "Lifehack not found on server" });
  }

  const qty = parseInt(amount, 10);
  if (isNaN(qty) || qty <= 0) {
    return res
      .status(400)
      .json({ error: "Количество должно быть положительным целым числом" });
  }

  // If wallet is connected, require cryptographic signature
  if (walletAddress) {
    if (!signatureHex || !payload) {
      return res.status(400).json({
        error:
          "Cryptographic signature and payload are required when wallet is connected",
      });
    }
    const lowercaseAddr = walletAddress.toLowerCase();
    const publicKeyPem = serverState.walletPublicKeys[lowercaseAddr];
    if (!publicKeyPem) {
      return res.status(403).json({
        error: "No public key registered for this wallet. Reconnect wallet.",
      });
    }

    // Parse and validate nonce
    let txData: {
      hackId: string;
      type: string;
      amount: number;
      nonce: number;
      timestamp: string;
    };
    try {
      txData = typeof payload === "string" ? JSON.parse(payload) : payload;
    } catch (e) {
      return res.status(400).json({ error: "Invalid signed payload format" });
    }

    const expectedNonce = serverState.walletNonces[lowercaseAddr] || 0;
    if (txData.nonce !== expectedNonce) {
      return res.status(403).json({
        error: `Replay attack blocked. Expected nonce: ${expectedNonce}, received: ${txData.nonce}`,
      });
    }

    // Verify ECDSA signature
    const payloadStr =
      typeof payload === "string" ? payload : JSON.stringify(payload);
    const isValid = verifySignature(publicKeyPem, payloadStr, signatureHex);
    if (!isValid) {
      return res.status(403).json({
        error: "Cryptographic signature verification failed for trade",
      });
    }

    // Increment nonce after successful verification
    serverState.walletNonces[lowercaseAddr] = expectedNonce + 1;
  }

  const currentPrice = hack.ticker;
  const totalCost = qty * currentPrice;

  if (type === "BUY") {
    if (serverState.balance < totalCost) {
      return res
        .status(400)
        .json({ error: "Недостаточно баланса для покупки долей" });
    }
    serverState.balance -= totalCost;
    hack.sharesOwned += qty;
  } else if (type === "SELL") {
    if (hack.sharesOwned < qty) {
      return res
        .status(400)
        .json({ error: "Недостаточно принадлежащих акций для продажи" });
    }
    serverState.balance += totalCost;
    hack.sharesOwned -= qty;
  } else {
    return res.status(400).json({ error: "Invalid trading type" });
  }

  // Supply-Demand Price Modification
  const priceMod = type === "BUY" ? 1.015 : 0.985;
  const updatedPrice = Math.min(350, Math.max(10, currentPrice * priceMod));

  // Update history
  const timeStr = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  hack.priceHistory = [
    ...hack.priceHistory,
    { time: timeStr, price: updatedPrice },
  ].slice(-8);

  hack.ticker = updatedPrice;
  hack.volume += qty;

  // Append transaction
  const newTx = {
    id: `tx-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    hackId,
    hackTitle: hack.title,
    type,
    amount: qty,
    pricePerShare: currentPrice,
    cost: totalCost,
    timestamp: new Date().toISOString(),
  };
  serverState.transactions.unshift(newTx);
  saveState();

  res.json(serverState);
});

// DEX AMM Liquidity Pool Simulation (Constant Product: x * y = k)
const DEX_POOLS: Record<
  string,
  { reserveA: number; reserveB: number; feeRate: number }
> = {
  "ETH-IQC": { reserveA: 50, reserveB: 50000, feeRate: 0.003 },
  "IQC-SPK": { reserveA: 30000, reserveB: 15000, feeRate: 0.005 },
  "ETH-SPK": { reserveA: 25, reserveB: 12500, feeRate: 0.004 },
};

// GET DEX pool quotes and reserves
app.get("/api/dex/pools", (req, res) => {
  const pools = Object.entries(DEX_POOLS).map(([pair, pool]) => {
    const [tokenA, tokenB] = pair.split("-");
    const price = pool.reserveB / pool.reserveA;
    return {
      pair,
      tokenA,
      tokenB,
      reserveA: +pool.reserveA.toFixed(6),
      reserveB: +pool.reserveB.toFixed(6),
      price: +price.toFixed(6),
      feeRate: pool.feeRate,
      tvl: +(pool.reserveA * 2 * (pair.startsWith("ETH") ? 1000 : 1)).toFixed(
        2,
      ),
    };
  });
  res.json({ pools });
});

// GET swap price quote
app.get("/api/dex/quote", (req, res) => {
  const { from, to, amount } = req.query;
  if (!from || !to || !amount) {
    return res.status(400).json({ error: "Missing from, to, or amount" });
  }

  const inputAmount = parseFloat(amount as string);
  if (isNaN(inputAmount) || inputAmount <= 0) {
    return res.status(400).json({ error: "Invalid amount" });
  }

  // Find matching pool
  const pairKey = `${from}-${to}`;
  const reversePairKey = `${to}-${from}`;
  let pool = DEX_POOLS[pairKey];
  let isReversed = false;

  if (!pool) {
    pool = DEX_POOLS[reversePairKey];
    isReversed = true;
  }

  if (!pool) {
    return res
      .status(400)
      .json({ error: `No liquidity pool found for ${from}/${to}` });
  }

  // AMM Constant Product: (x + dx)(y - dy) = x * y
  const reserveIn = isReversed ? pool.reserveB : pool.reserveA;
  const reserveOut = isReversed ? pool.reserveA : pool.reserveB;
  const amountInAfterFee = inputAmount * (1 - pool.feeRate);
  const outputAmount =
    (reserveOut * amountInAfterFee) / (reserveIn + amountInAfterFee);
  const priceImpact = (inputAmount / (reserveIn + inputAmount)) * 100;
  const executionRate = outputAmount / inputAmount;
  const fee = inputAmount * pool.feeRate;

  res.json({
    from,
    to,
    inputAmount,
    outputAmount: +outputAmount.toFixed(6),
    executionRate: +executionRate.toFixed(6),
    priceImpact: +priceImpact.toFixed(4),
    fee: +fee.toFixed(6),
    feeRate: pool.feeRate,
  });
});

// POST execute DEX swap (with optional signature)
app.post("/api/dex/swap", (req, res) => {
  const { from, to, amount, walletAddress, signatureHex, payload } = req.body;
  if (!from || !to || !amount) {
    return res.status(400).json({ error: "Missing swap parameters" });
  }

  const inputAmount = parseFloat(amount);
  if (isNaN(inputAmount) || inputAmount <= 0) {
    return res.status(400).json({ error: "Invalid swap amount" });
  }

  // Require cryptographic signature when wallet is connected
  if (walletAddress) {
    if (!signatureHex || !payload) {
      return res.status(400).json({
        error:
          "Cryptographic signature and payload are required when wallet is connected",
      });
    }
    const lowercaseAddr = walletAddress.toLowerCase();
    const publicKeyPem = serverState.walletPublicKeys[lowercaseAddr];
    if (!publicKeyPem) {
      return res
        .status(403)
        .json({ error: "No public key registered for wallet" });
    }

    let txData: any;
    try {
      txData = typeof payload === "string" ? JSON.parse(payload) : payload;
    } catch (e) {
      return res.status(400).json({ error: "Invalid signed payload" });
    }

    const expectedNonce = serverState.walletNonces[lowercaseAddr] || 0;
    if (txData.nonce !== expectedNonce) {
      return res
        .status(403)
        .json({ error: `Replay attack blocked. Nonce mismatch.` });
    }

    const payloadStr =
      typeof payload === "string" ? payload : JSON.stringify(payload);
    if (!verifySignature(publicKeyPem, payloadStr, signatureHex)) {
      return res
        .status(403)
        .json({ error: "Signature verification failed for DEX swap" });
    }

    serverState.walletNonces[lowercaseAddr] = expectedNonce + 1;
  }

  // Find pool
  const pairKey = `${from}-${to}`;
  const reversePairKey = `${to}-${from}`;
  let pool = DEX_POOLS[pairKey];
  let isReversed = false;

  if (!pool) {
    pool = DEX_POOLS[reversePairKey];
    isReversed = true;
  }

  if (!pool) {
    return res
      .status(400)
      .json({ error: `No liquidity pool for ${from}/${to}` });
  }

  // Balance checks
  if (from === "ETH" && serverState.ethBalance < inputAmount) {
    return res.status(400).json({ error: "Insufficient ETH balance" });
  }
  if (from === "IQC" && serverState.balance < inputAmount) {
    return res.status(400).json({ error: "Insufficient IQC balance" });
  }
  if (from === "SPK" && serverState.sparkBalance < inputAmount) {
    return res.status(400).json({ error: "Insufficient SPK balance" });
  }

  // AMM calculation
  const reserveIn = isReversed ? pool.reserveB : pool.reserveA;
  const reserveOut = isReversed ? pool.reserveA : pool.reserveB;
  const amountInAfterFee = inputAmount * (1 - pool.feeRate);
  const outputAmount =
    (reserveOut * amountInAfterFee) / (reserveIn + amountInAfterFee);

  // Update pool reserves
  if (isReversed) {
    pool.reserveB += inputAmount;
    pool.reserveA -= outputAmount;
  } else {
    pool.reserveA += inputAmount;
    pool.reserveB -= outputAmount;
  }

  // Update user balances
  const balanceOps: Record<string, (delta: number) => void> = {
    ETH: (d) => {
      serverState.ethBalance += d;
    },
    IQC: (d) => {
      serverState.balance += d;
    },
    SPK: (d) => {
      serverState.sparkBalance += d;
    },
  };

  balanceOps[from](-inputAmount);
  balanceOps[to](+outputAmount);

  // Round SPK to integer
  serverState.sparkBalance = Math.round(serverState.sparkBalance);

  // Log transaction
  serverState.transactions.unshift({
    id: `tx-dex-${Date.now()}`,
    hackId: `dex-${from.toLowerCase()}-${to.toLowerCase()}`,
    hackTitle: `DEX Swap: ${inputAmount.toFixed(4)} ${from} → ${outputAmount.toFixed(4)} ${to}`,
    type: "SWAP",
    amount: +outputAmount.toFixed(6),
    pricePerShare: +(outputAmount / inputAmount).toFixed(6),
    cost: inputAmount,
    trader: "DEX AMM Router",
    timestamp: new Date().toISOString(),
  });

  saveState();

  res.json({
    success: true,
    from,
    to,
    inputAmount,
    outputAmount: +outputAmount.toFixed(6),
    state: serverState,
  });
});

// POST import cryptographically signed patent into the shared online catalog
app.post("/api/patent/import", async (req, res) => {
  const { patentData, publicKey, signature } = req.body || {};

  if (
    !patentData?.title ||
    !patentData?.description ||
    !publicKey ||
    !signature
  ) {
    return res.status(400).json({ error: "Неверный формат крипто-патента" });
  }

  const payloadStr = JSON.stringify(patentData);
  if (!verifySignature(publicKey, payloadStr, signature)) {
    return res.status(403).json({ error: "Подпись крипто-патента не валидна" });
  }

  const sanitizedTitle = sanitizeHTML(String(patentData.title));
  const sanitizedDescription = sanitizeHTML(String(patentData.description));
  const sanitizedCategory = sanitizeHTML(
    String(patentData.category || "Импортированные патенты"),
  );
  const sanitizedAuthor = sanitizeHTML(
    String(patentData.author || "Импортированный автор"),
  );

  if (sanitizedTitle.length > 150) {
    return res.status(400).json({
      error: "Заголовок патента слишком длинный (максимум 150 знаков)",
    });
  }

  const totalWords =
    sanitizedDescription.trim() === ""
      ? 0
      : sanitizedDescription.trim().split(/\s+/).length;
  if (totalWords < 15) {
    return res
      .status(400)
      .json({ error: "Описание патента должно содержать минимум 15 слов" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const dup = await checkDuplicateAgainstCatalog(
    sanitizedTitle,
    sanitizedDescription,
    serverState.lifehacks,
    apiKey && apiKey !== "MY_GEMINI_API_KEY" ? apiKey : null,
  );

  if (dup.action === "reject") {
    return res.status(400).json({
      error: `Импорт отклонён: слишком похоже на «${dup.matchingTitle}» (сходство ${(dup.maxSimilarity * 100).toFixed(0)}%, метод: ${dup.method}).`,
    });
  }

  let finalId = String(patentData.id || `lh-imported-${Date.now()}`);
  if (serverState.lifehacks.some((lh: any) => lh.id === finalId)) {
    finalId = `lh-imported-${Date.now()}`;
  }

  let forkOfId: string | undefined = undefined;
  if (dup.action === "fork" && dup.matchingHackId) {
    forkOfId = dup.matchingHackId;
    const parent = serverState.lifehacks.find((lh: any) => lh.id === forkOfId);
    if (parent) parent.fe = (parent.fe || 0) + 1;
  }

  const baseScore = clampNumber(patentData.score, 0, 100, 70);
  const tickerFromEval = patentData.evaluations?.market_ticker;
  const ticker = clampNumber(patentData.ticker ?? tickerFromEval, 10, 350, 50);
  const timeStr = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  const importedHack: any = {
    id: finalId,
    title: sanitizedTitle,
    description: sanitizedDescription,
    category: sanitizedCategory,
    author: sanitizedAuthor,
    score: Math.round(baseScore),
    ticker,
    volume: clampNumber(patentData.volume, 0, Number.MAX_SAFE_INTEGER, 0),
    sharesOwned: 0,
    priceHistory:
      Array.isArray(patentData.priceHistory) && patentData.priceHistory.length
        ? patentData.priceHistory
        : [{ time: timeStr, price: ticker }],
    evaluations: normalizeEvaluations(patentData.evaluations, baseScore),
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

  serverState.lifehacks.unshift(importedHack);
  saveState();
  res.json(serverState);
});

// POST register new evaluated lifehack to lists
app.post("/api/hack", async (req, res) => {
  const { title, description, category, evaluations } = req.body;

  if (!title || !description || !category || !evaluations) {
    return res
      .status(400)
      .json({ error: "Введены некорректные или неполные данные лайфхака" });
  }

  const sanitizedTitle = sanitizeHTML(title);
  const sanitizedDescription = sanitizeHTML(description);
  const sanitizedCategory = sanitizeHTML(category);

  // 1. Title Length Limit (150 chars max)
  if (sanitizedTitle.length > 150) {
    return res.status(400).json({
      error:
        "Превышена максимальная длина заголовка лота (максимум 150 знаков)",
    });
  }

  // 2. Minimum Words length check (15 words min)
  const totalWords =
    sanitizedDescription.trim() === ""
      ? 0
      : sanitizedDescription.trim().split(/\s+/).length;
  if (totalWords < 15) {
    return res.status(400).json({
      error:
        "Описание слишком короткое. Требуется детальное описание минимум в 15 слов",
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const dup = await checkDuplicateAgainstCatalog(
    sanitizedTitle,
    sanitizedDescription,
    serverState.lifehacks,
    apiKey && apiKey !== "MY_GEMINI_API_KEY" ? apiKey : null,
  );

  let forkOfId: string | undefined = undefined;
  if (dup.action === "reject") {
    return res.status(400).json({
      error: `Слишком похоже на «${dup.matchingTitle}» (сходство ${(dup.maxSimilarity * 100).toFixed(0)}%, метод: ${dup.method}). Дубликат отклонён.`,
    });
  }
  if (dup.action === "fork" && dup.matchingHackId) {
    forkOfId = dup.matchingHackId;
    const parent = serverState.lifehacks.find(
      (lh: { id: string }) => lh.id === forkOfId,
    );
    if (parent) parent.fe = (parent.fe || 0) + 1;
  }

  const startPrice = parseFloat(evaluations.market_ticker) || 50.0;
  const timeStr = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const scoreAvg = Math.round(
    (evaluations.tech_wizard.score +
      evaluations.eco_optimist.score +
      evaluations.budget_master.score +
      evaluations.time_saver.score) /
      4,
  );

  const newHack: any = {
    id: `lh-custom-${Date.now()}`,
    title: sanitizedTitle,
    description: sanitizedDescription,
    category: sanitizedCategory,
    author: "Вы (Инвестор)",
    score: scoreAvg,
    ticker: startPrice,
    volume: 0,
    sharesOwned: 0,
    priceHistory: [
      { time: "Вчера", price: startPrice * 0.9 },
      { time: timeStr, price: startPrice },
    ],
    evaluations,
    version: 1,
    createdAt: new Date().toISOString(),
    vn: 3,
    sf: 0.95,
    dc: 1.2,
    fe: 0,
    ravg: +(scoreAvg / 10).toFixed(1),
    moderationStatus: "pending",
    ...(forkOfId ? { forkOf: forkOfId } : {}),
  };

  serverState.lifehacks.unshift(newHack);
  saveState();
  res.json(serverState);
});

// POST moderate pending lifehack (approve / reject)
app.post("/api/moderate", (req, res) => {
  const { hackId, action } = req.body;
  if (!hackId || !["approve", "reject"].includes(action)) {
    return res
      .status(400)
      .json({ error: "hackId and action (approve|reject) required" });
  }
  const hack = serverState.lifehacks.find(
    (lh: { id: string }) => lh.id === hackId,
  );
  if (!hack) {
    return res.status(404).json({ error: "Lifehack not found" });
  }
  hack.moderationStatus = action === "approve" ? "approved" : "rejected";
  if (action === "approve") {
    hack.vn = (hack.vn || 0) + 1;
  }
  saveState();
  res.json(serverState);
});

// POST apply brainstorm upgradation to lifehack
app.post("/api/upgrade", (req, res) => {
  const {
    hackId,
    upgradedTitle,
    upgradedDescription,
    mutationScore,
    newPrice,
  } = req.body;
  if (!hackId || !upgradedTitle || !upgradedDescription) {
    return res
      .status(400)
      .json({ error: "Missing required upgrade parameters" });
  }

  const hack = serverState.lifehacks.find((lh: any) => lh.id === hackId);
  if (!hack) {
    return res.status(404).json({ error: "Lifehack not found for upgrade" });
  }

  const sanitizedTitle = sanitizeHTML(upgradedTitle);
  const sanitizedDescription = sanitizeHTML(upgradedDescription);

  const timeStr = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  hack.title = sanitizedTitle;
  hack.description = sanitizedDescription;
  hack.score = Math.round((hack.score + mutationScore) / 2);
  hack.ticker = newPrice;
  hack.version += 1;
  hack.priceHistory = [
    ...hack.priceHistory,
    { time: timeStr, price: newPrice },
  ].slice(-8);
  saveState();

  res.json(serverState);
});

// POST update reputation or wallet metadata
app.post("/api/state/update-metadata", (req, res) => {
  const { balance, reputation, sparkBalance } = req.body;
  if (balance !== undefined) serverState.balance = balance;
  if (reputation !== undefined) serverState.reputation = reputation;
  if (sparkBalance !== undefined) serverState.sparkBalance = sparkBalance;
  saveState();
  res.json(serverState);
});

// API Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Cooperative Intelligence Lifehack Exchange is running",
  });
});

// Evaluate a new Lifehack (Collaborative Multi-Agent Scoring)
app.post("/api/gemini/evaluate", async (req, res) => {
  const { title, description, category } = req.body;
  if (!title || !description) {
    return res.status(400).json({ error: "Missing title or description" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.log(
      "Using Mock Evaluation because GEMINI_API_KEY is not configured.",
    );
    return res.json(mockEvaluate(title, description));
  }

  try {
    const ai = getGeminiClient();
    const prompt = `Вы — система кооперативного интеллекта, состоящая из 4 специализированных ИИ-агентов:
1. БытТек (Tech & Gadgets Specialist) - ценит автоматизацию, ИТ, датчики, гаджеты, 3D-печать, умный дом.
2. ЭкоСбережение (Eco & Sustainability Specialist) - ценит заботу о планете, ресайклинг, сокращение мусора, экономию воды/энергии.
3. БюджетОптима (Frugal Finance Specialist) - ценит копеечную стоимость, отказ от переплат, замену дорогих вещей копеечными аналогами.
4. ТаймХакер (Time & Productivity Specialist) - ценит скорость, эргономику, устранение рутины, быстрое освоение.

Проанализируйте следующий лайфхак:
Название: "${title}"
Описание: "${description}"
Категория: "${category || "Разное"}"

Оцените этот лайфхак от лица каждого ИИ-агента. Дайте каждому оценку от 0 до 100 (score) в зависимости от того, насколько лайфхак соответствует приоритетам конкретного агента, краткую аргументированную рецензию (critique) на русском языке, а также выделите по одному главному плюсу (pro) и минусу (con) на русском языке.
Также составьте краткое итоговое заключение (summary) от всей коллегии экспертов и определите начальную котировку курса акций лайфхака (market_ticker) в IQ-коинах (это число от 25.00 до 150.00 в виде строки с двумя знаками после запятой).

Ответьте СТРОГО в формате JSON, соответствующем следующему шаблону (не пишите никаких вступительных или завершающих фраз, только валидный JSON):
{
  "tech_wizard": { "score": 85, "critique": "текст рецензии", "pro": "основной плюс", "con": "основной минус" },
  "eco_optimist": { "score": 90, "critique": "текст рецензии", "pro": "основной плюс", "con": "основной минус" },
  "budget_master": { "score": 75, "critique": "текст рецензии", "pro": "основной плюс", "con": "основной минус" },
  "time_saver": { "score": 60, "critique": "текст рецензии", "pro": "основной плюс", "con": "основной минус" },
  "summary": "общее заключение коллегии",
  "market_ticker": "78.40"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: [
            "tech_wizard",
            "eco_optimist",
            "budget_master",
            "time_saver",
            "summary",
            "market_ticker",
          ],
          properties: {
            tech_wizard: {
              type: Type.OBJECT,
              required: ["score", "critique", "pro", "con"],
              properties: {
                score: { type: Type.INTEGER },
                critique: { type: Type.STRING },
                pro: { type: Type.STRING },
                con: { type: Type.STRING },
              },
            },
            eco_optimist: {
              type: Type.OBJECT,
              required: ["score", "critique", "pro", "con"],
              properties: {
                score: { type: Type.INTEGER },
                critique: { type: Type.STRING },
                pro: { type: Type.STRING },
                con: { type: Type.STRING },
              },
            },
            budget_master: {
              type: Type.OBJECT,
              required: ["score", "critique", "pro", "con"],
              properties: {
                score: { type: Type.INTEGER },
                critique: { type: Type.STRING },
                pro: { type: Type.STRING },
                con: { type: Type.STRING },
              },
            },
            time_saver: {
              type: Type.OBJECT,
              required: ["score", "critique", "pro", "con"],
              properties: {
                score: { type: Type.INTEGER },
                critique: { type: Type.STRING },
                pro: { type: Type.STRING },
                con: { type: Type.STRING },
              },
            },
            summary: { type: Type.STRING },
            market_ticker: { type: Type.STRING },
          },
        },
      },
    });

    const textOutput = response.text || "";
    try {
      const parsedData = JSON.parse(textOutput.trim());
      res.json(parsedData);
    } catch (parseError) {
      console.error("Failed to parse output JSON, returning mock.", textOutput);
      res.json(mockEvaluate(title, description));
    }
  } catch (err: any) {
    console.error("Gemini API Error in evaluate:", err);
    res.json(mockEvaluate(title, description));
  }
});

// Real-time cooperative brainstorming to upgrade a Lifehack inside the Exchange
app.post("/api/gemini/brainstorm", async (req, res) => {
  const { title, description, userPrompt, chosenAgents } = req.body;
  if (!title || !description || !userPrompt) {
    return res
      .status(400)
      .json({ error: "Missing parameters for brainstorming" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.log(
      "Using Mock Brainstorm because GEMINI_API_KEY is not configured.",
    );
    return res.json(mockBrainstorm(title, description, userPrompt));
  }

  try {
    const ai = getGeminiClient();
    const agentsText =
      chosenAgents && chosenAgents.length > 0
        ? chosenAgents.join(", ")
        : "БытТек, ЭкоСбережение, БюджетОптима, ТаймХакер";

    const systemPrompt = `Вы ведете симуляцию живого диалога на русском языке между ИИ-агентами инвестиционной биржи в «Мозговом Штурме» (комнате кооперативного интеллекта).
Агенты обсуждают, как НА ПРАКТИКЕ улучшить конкретный бытовой лайфхак по запросу пользователя.

Лайфхак:
Название: "${title}"
Описание: "${description}"

Запрос пользователя к улучшению (игровой вызов): "${userPrompt}"
Участвующие эксперты: ${agentsText}

Сгенерируйте:
1. "dialogue": Массив из 3-4 реплик дискуссии между экспертами (например, БюджетОптима сомневается в стоимости датчиков, БытТек лаконично предлагает копеечную замену платы, ЭкоСбережение радуется повторному использованию старого корпуса, ТаймХакер встраивает это в рутину). Текст должен быть живым, остроумным, конструктивным и на русском языке.
2. "upgradedTitle": Новое ультимативное прокачанное название лайфхака.
3. "upgradedDescription": Прокачанное описание лайфхака на основе предложений агентов, содержащее детальные шаги реализации и конкретную выгоду.
4. "innovationScore": Индекс инновационности новой концепции от 80 до 100.
5. "newValue": Новая ориентировочная стоимость акции данного усовершенствованного лайфхака на бирже в IQ-коинах (целое число от 110 до 220).

Ответьте СТРОГО в формате JSON, соответствующем следующему шаблону (без лишнего текста, только валидный JSON):
{
  "dialogue": [
    { "agent": "БытТек", "text": "Давайте добавим..." },
    { "agent": "БюджетОптима", "text": "Но ведь это дорого! Лучше..." }
  ],
  "upgradedTitle": "Новое название",
  "upgradedDescription": "Новое детальное описание с рекомендациями экспертов",
  "innovationScore": 95,
  "newValue": 145
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: systemPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: [
            "dialogue",
            "upgradedTitle",
            "upgradedDescription",
            "innovationScore",
            "newValue",
          ],
          properties: {
            dialogue: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["agent", "text"],
                properties: {
                  agent: { type: Type.STRING },
                  text: { type: Type.STRING },
                },
              },
            },
            upgradedTitle: { type: Type.STRING },
            upgradedDescription: { type: Type.STRING },
            innovationScore: { type: Type.INTEGER },
            newValue: { type: Type.INTEGER },
          },
        },
      },
    });

    const textOutput = response.text || "";
    try {
      const parsedData = JSON.parse(textOutput.trim());
      res.json(parsedData);
    } catch (parseError) {
      console.error(
        "Failed to parse brainstorm JSON, returning fallback.",
        textOutput,
      );
      res.json(mockBrainstorm(title, description, userPrompt));
    }
  } catch (err: any) {
    console.error("Gemini API Error in brainstorm:", err);
    res.json(mockBrainstorm(title, description, userPrompt));
  }
});

// Generate dynamic random creative lifehacks for the initial marketplace rotation
app.post("/api/gemini/generate-hack", async (req, res) => {
  const { keyword } = req.body;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.log(
      "Using static generator because GEMINI_API_KEY is not defined.",
    );
    const randomKeywords = [
      "кухня",
      "кабели",
      "пластик",
      "гараж",
      "время",
      "цветы",
      "чистка",
    ];
    const activeKey =
      keyword ||
      randomKeywords[Math.floor(Math.random() * randomKeywords.length)];
    return res.json({
      title: `Супер Идея для категории: ${activeKey}`,
      description: `Уникальный способ справиться с бытовой проблемой в сфере ${activeKey}. Берем ненужные зажимы для бумаг, фиксируем их на краю стола и продеваем через них кабели зарядки. Это экономит нервы, упорядочивает пространство и не стоит абсолютно ничего!`,
      category:
        activeKey === "кухня"
          ? "Кухня и Еда"
          : activeKey === "кабели"
            ? "Организация пространства"
            : "Бытовая магия",
    });
  }

  try {
    const ai = getGeminiClient();
    const prompt = `Сгенерируйте один гениальный, необычный бытовой лайфхак на русском языке${keyword ? ` на тему "${keyword}"` : ""}.
Лайфхак должен быть реалистичным, забавным, но при этом действительно рабочим.

Верните строго JSON в формате:
{
  "title": "Интригующее и четкое название лайфхака",
  "description": "Описание идеи, как ее сделать, почему это круто.",
  "category": "Категория (например: Кухня, Технологии, Экология, Продуктивность, Дом и Быт)"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["title", "description", "category"],
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            category: { type: Type.STRING },
          },
        },
      },
    });

    const output = (response.text || "").trim();
    const data = JSON.parse(output);
    res.json(data);
  } catch (err) {
    console.error("Error generating lifehack via Gemini:", err);
    res.json({
      title: "Держатель кабелей из канцелярских скрепок",
      description:
        "Берем ненужные зажимы для бумаг, фиксируем их на краю стола и продеваем через них кабели зарядки. Это экономит нервы, упорядочивает пространство и не стоит абсолютно ничего!",
      category: "Организация пространства",
    });
  }
});

app.post("/api/gemini/parse-voice-draft", async (req, res) => {
  const { transcript, lang } = req.body;
  if (!transcript) {
    return res.status(400).json({ error: "Missing transcript" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    // Return mock evaluation and mock parsed result
    const title =
      lang === "RU"
        ? "Инновационная бытовая идея"
        : "Innovative Household Concept";
    const description = transcript;
    const category = lang === "RU" ? "Дом и Быт" : "Home & Life";
    const evaluations = mockEvaluate(title, description);

    return res.json({
      title,
      description,
      category,
      evaluations: {
        ...evaluations,
        market_ticker: (50 + Math.random() * 80).toFixed(2),
      },
    });
  }

  try {
    const ai = getGeminiClient();
    const prompt = `Вы — система кооперативного интеллекта. Пользователь продиктовал следующую сырую идею (голос):
"${transcript}"

Выполните следующие действия:
1. Выделите короткое, емкое и привлекательное название идеи (title) на языке lang=${lang || "RU"} (максимум 5-6 слов).
2. Напишите детальное описание (description) на языке lang=${lang || "RU"} (минимум 15-20 слов), исправив грамматику и структурировав саму суть.
3. Выберите одну из категорий (category) на языке lang=${lang || "RU"}: "Дом и Быт" (Home & Life), "Кухня и Еда" (Kitchen & Food), "Технологии" (Technology), "Экология" (Ecology), "Продуктивность" (Productivity).
4. Проанализируйте и оцените получившийся лайфхак от лица 4 ИИ-агентов: БытТек (tech_wizard), ЭкоСбережение (eco_optimist), БюджетОптима (budget_master), ТаймХакер (time_saver). Дайте каждому оценку от 0 до 100, краткую рецензию (critique), плюсы (pro) и минусы (con).
5. Напишите общее заключение (summary) и установите начальный курс акций (market_ticker) от 25.00 до 150.00.

Ответьте СТРОГО в формате JSON, соответствующем следующему шаблону (не пишите никаких вступительных или завершающих фраз, только валидный JSON):
{
  "title": "Название лайфхака",
  "description": "Детальное структурированное описание",
  "category": "Категория",
  "evaluations": {
    "tech_wizard": { "score": 85, "critique": "текст рецензии", "pro": "основной плюс", "con": "основной минус" },
    "eco_optimist": { "score": 90, "critique": "текст рецензии", "pro": "основной плюс", "con": "основной минус" },
    "budget_master": { "score": 75, "critique": "текст рецензии", "pro": "основной плюс", "con": "основной минус" },
    "time_saver": { "score": 60, "critique": "текст рецензии", "pro": "основной плюс", "con": "основной минус" },
    "summary": "общее заключение коллегии",
    "market_ticker": "78.40"
  }
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["title", "description", "category", "evaluations"],
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            category: { type: Type.STRING },
            evaluations: {
              type: Type.OBJECT,
              required: [
                "tech_wizard",
                "eco_optimist",
                "budget_master",
                "time_saver",
                "summary",
                "market_ticker",
              ],
              properties: {
                tech_wizard: {
                  type: Type.OBJECT,
                  required: ["score", "critique", "pro", "con"],
                  properties: {
                    score: { type: Type.INTEGER },
                    critique: { type: Type.STRING },
                    pro: { type: Type.STRING },
                    con: { type: Type.STRING },
                  },
                },
                eco_optimist: {
                  type: Type.OBJECT,
                  required: ["score", "critique", "pro", "con"],
                  properties: {
                    score: { type: Type.INTEGER },
                    critique: { type: Type.STRING },
                    pro: { type: Type.STRING },
                    con: { type: Type.STRING },
                  },
                },
                budget_master: {
                  type: Type.OBJECT,
                  required: ["score", "critique", "pro", "con"],
                  properties: {
                    score: { type: Type.INTEGER },
                    critique: { type: Type.STRING },
                    pro: { type: Type.STRING },
                    con: { type: Type.STRING },
                  },
                },
                time_saver: {
                  type: Type.OBJECT,
                  required: ["score", "critique", "pro", "con"],
                  properties: {
                    score: { type: Type.INTEGER },
                    critique: { type: Type.STRING },
                    pro: { type: Type.STRING },
                    con: { type: Type.STRING },
                  },
                },
                summary: { type: Type.STRING },
                market_ticker: { type: Type.STRING },
              },
            },
          },
        },
      },
    });

    const output = (response.text || "").trim();
    const data = JSON.parse(output);
    res.json(data);
  } catch (err: any) {
    console.error("Failed to parse voice draft via Gemini:", err);
    res
      .status(500)
      .json({ error: "Failed to parse voice draft: " + err.message });
  }
});

app.post("/api/gemini/transcribe", async (req, res) => {
  const { audio, mimeType } = req.body;
  if (!audio) {
    return res.status(400).json({ error: "Missing audio data" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return res.json({
      text: "Привет! Это демонстрационная расшифровка аудиозаписи, так как GEMINI_API_KEY не задан.",
    });
  }

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          inlineData: {
            data: audio, // base64 string
            mimeType: mimeType || "audio/webm",
          },
        },
        "Распознай аудиозапись и переведи ее в текст на русском языке. Верни только расшифрованный текст без комментариев.",
      ],
    });

    res.json({ text: (response.text || "").trim() });
  } catch (err: any) {
    console.error("Audio transcription error via Gemini:", err);
    res.status(500).json({ error: err.message });
  }
});

// ----------------- VITE & STATIC HANDLING -----------------

async function startRenderingServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));

    // SPA fallback
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server runs on port ${PORT}`);
  });
}

startRenderingServer().catch((err) => {
  console.error("Failed to start server:", err);
});

// Background Trader Simulation Loop: Runs every 12 seconds
const BOT_TRADERS = [
  "БытТек (Бот)",
  "ЭкоСбережение (Бот)",
  "БюджетОптима (Бот)",
  "ТаймХакер (Бот)",
  "CryptoInvestor",
  "L2_GasLord",
  "Lifehack_Chaser",
  "Sustain_Trade",
];

setInterval(() => {
  try {
    if (!serverState.lifehacks || serverState.lifehacks.length === 0) return;

    // 75% chance to execute a dynamic sim trade on interval
    if (Math.random() > 0.75) return;

    // Pick a random lifehack
    const randomIndex = Math.floor(
      Math.random() * serverState.lifehacks.length,
    );
    const hack = serverState.lifehacks[randomIndex];

    // Pick random trade type and amount
    const type = Math.random() > 0.4 ? "BUY" : "SELL";
    const amount = Math.floor(1 + Math.random() * 8); // 1 to 8 shares

    const traderName =
      BOT_TRADERS[Math.floor(Math.random() * BOT_TRADERS.length)];
    const currentPrice = hack.ticker;
    const totalCost = amount * currentPrice;

    // Make the trade
    if (type === "BUY") {
      hack.volume += amount;
    } else {
      hack.volume += amount;
    }

    // Dynamic price fluctuation on trade impact
    const priceMod = type === "BUY" ? 1 + 0.005 * amount : 1 - 0.005 * amount;
    const updatedPrice = Math.min(350, Math.max(10, currentPrice * priceMod));

    // Update history
    const timeStr = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    hack.priceHistory = [
      ...hack.priceHistory,
      { time: timeStr, price: updatedPrice },
    ].slice(-8);

    hack.ticker = updatedPrice;

    // Append bot transaction to operations pool
    const newTx = {
      id: `tx-bot-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      hackId: hack.id,
      hackTitle: hack.title,
      type: type as "BUY" | "SELL",
      amount,
      pricePerShare: currentPrice,
      cost: totalCost,
      timestamp: new Date().toISOString(),
      trader: traderName,
    };

    serverState.transactions.unshift(newTx);
    // Keep transactions list in check to prevent memory bloat
    if (serverState.transactions.length > 50) {
      serverState.transactions = serverState.transactions.slice(0, 50);
    }

    saveState();
  } catch (err) {
    console.error("Failed to run background simulation step:", err);
  }
}, 12000);
