export type Language = "RU" | "EN";

export const TRANSLATIONS: Record<Language, Record<string, string>> = {
  RU: {
    // Header
    appName: "СИНЕРГИЯ ИНТЕЛЛЕКТА",
    appSubtitle: "Автономный каталог — без сервера, данные в браузере",
    appVersionBadge: "OFFLINE",
    prototypeBanner: "Автономный режим: всё работает в браузере (IndexedDB). IQC/SPK — игровые кредиты. ИИ — через ваш ключ Gemini или демо-режим.",
    autonomousBadge: "Автономно",
    autonomousHint: "Нет backend: состояние в IndexedDB, API эмулируется локально",
    settingsBtn: "Настройки",
    settingsTitle: "Настройки",
    settingsAutonomousDesc: "Данные в IndexedDB. Выберите источник ИИ: демо (офлайн), локальная модель в браузере (WebGPU) или облако Gemini с вашего устройства.",
    settingsAiProvider: "Источник ИИ-агентов",
    settingsSave: "Сохранить",
    settingsSaved: "Сохранено",
    settingsGeminiKey: "Ключ Google Gemini",
    settingsGeminiPlaceholder: "API key из Google AI Studio",
    providerDemo: "Демо (без сети для ИИ)",
    providerDemoHint: "Встроенные ответы — мгновенно, без загрузки модели",
    providerLocal: "Локальная LLM (WebLLM)",
    providerLocalHint: "~600 МБ, WebGPU, кэш в браузере, без сервера и без Google",
    providerGemini: "Облако Gemini",
    providerGeminiHint: "Запрос с устройства в Google AI — нужен API-ключ",
    providerDemoActive: "Активен демо-режим: оценки генерируются локально по шаблону.",
    localLlmTitle: "Локальная модель в браузере",
    localLlmDownload: "Скачать и загрузить",
    localLlmReload: "Перезагрузить",
    localLlmUnload: "Выгрузить из памяти",
    localLlmNoWebGpu: "WebGPU не найден. Откройте в Chrome или Edge 113+.",
    localLlmCacheHint: "Первый запуск качает модель с Hugging Face; повторные — из кэша браузера.",
    aiActivityIndex: "Индекс Активности ИИ",
    aiActivityValue: "Демо / WebLLM / Gemini",
    currentTrend: "Текущий Тренд",
    walletBalance: "Баланс",
    sparkPower: "Энергия SPK",
    reputation: "Репутация",
    shares: "Акции",
    tickerTapePrefix: "Лента идей",
    tickerTapeText: "🔥 ИИ-агенты оценивают бытовые лайфхаки • 🌿 Новые идеи проходят пре-модерацию • ⚡ Симуляция IQC — только в этом приложении • 💰 Укажите GEMINI_API_KEY для живых оценок • Улучшайте идеи в «Мозговом штурме»",

    // Navigation Tabs
    tabMarket: "Каталог и симуляция",
    tabBrainstorm: "Мозговой штурм",
    tabPortfolio: "Мой Портфель",
    tabActionFeed: "Лента верификации",
    tabSystemSpecs: "Симулятор SPK",

    // Market / Left filter sidebar
    availableAssets: "Одобренные лайфхаки:",
    lotsCount: "лотов",
    outOf: "из",
    categoryLabel: "Категория:",
    versionLabel: "Версия:",
    searchLabel: "Поиск по ключевому слову:",
    searchPlaceholder: "Искать лот...",
    sortLabel: "Сортировка активов:",
    resetFilters: "СБРОСИТЬ ВСЕ ФИЛЬТРЫ И СОРТИРОВКУ",
    noLotsFound: "Нет лотов с выбранными фильтрами. Попробуйте сбросить параметры.",
    youHaveShares: "У вас: {amount} акц.",
    overallScore: "Общие баллы:",

    // Sort options
    sortScoreDesc: "📋 Высший рейтинг ИИ (сначала лучшие)",
    sortTickerDesc: "📈 Шаг цены: Сначала дорогие (IQC ↓)",
    sortTickerAsc: "📉 Шаг цены: Сначала дешевые (IQC ↑)",
    sortVersionDesc: "🧬 Версия эволюции: Новые версии (v2+)",
    sortTitle: "📝 Буквенный: Название лота (А-Я)",

    // Right Column: Asset Details Page
    author: "Автор лота",
    version: "Версия структуры",
    techVn: "Верификаций",
    techSf: "Коэфф. Безопасности",
    techDc: "Сложность Синтеза",
    techFe: "Вилки трафика",
    techRavg: "Взвешенный балл",
    priceChartTitle: "Игровой курс (IQC)",
    historyHour: "время",
    historyPrice: "курс",
    critiqueTitle: "Экспертиза Нейро-Агентов",
    pros: "За",
    cons: "Против",
    summaryOpinion: "Итоговый вердикт:",
    tradeDeskTitle: "Торговый Терминал",
    liquidFunds: "Свободные средства:",
    estimatedPrice: "Оценочная стоимость:",
    actionBuy: "КУПИТЬ АКЦИИ",
    actionSell: "ПРОДАТЬ АКЦИИ",
    amountToTrade: "Количество долей:",
    insufficientFunds: "Недостаточно средств",
    insufficientShares: "Недостаточно акций для продажи",
    notOwnedShares: "У вас нет акций этого инновационного лота",

    // Brainstorm tab (evolution)
    evolutionRoomTitle: "СИНЕРГЕТИЧЕСКАЯ УЛУЧШАЙКА v2",
    evolutionSelectHack: "Выберите базовый лайфхак для эволюции",
    evolutionEmptyList: "Нет лотов для интеллектуальной мутации. Запустите или добавьте новый в ленте верификации!",
    currentSpecs: "Текущие спецификации версии v",
    upgradeInputs: "Интеллектуальная надстройка ИИ",
    upgradeTitleLabel: "Эволюционировавшее Название (v{next}):",
    upgradeDescLabel: "Улучшенное полное описание (v{next}):",
    upgradeScoreBonus: "Предварительный бонус Мутаций:",
    upgradeNewPrice: "Новая базовая котировка:",
    applyUpgradeBtn: "ПРИМЕНИТЬ ИИ-МУТАЦИЮ ДЛЯ ЛОТА",
    activeUpgradeSelect: "Выберите лайфхак из левого списка для начала штурма.",

    // Portfolio tab
    portfolioOverview: "Обзор Вашего Инвестиционного Портфеля",
    portfolioTotalValue: "Баланс + Оценка долей:",
    portfolioCash: "Свободный баланс:",
    portfolioAssetsEst: "Оценка акций на бирже:",
    portfolioHeaderTitle: "Ваши активные доли инноваций",
    portfolioEmpty: "Вы еще не приобрели ни одной доли инновационных активов. Перейдите на вкладку торгов для совершения первых сделок!",
    portfolioSharesOwnedLabel: "Долей в портфеле:",
    portfolioCurrentTicker: "Текущий курс:",
    portfolioCostPrice: "Общая стоимость долей:",

    // Action Feed / Verification tab
    actionFeedTitle: "ПРЕ-МОДЕРАЦИЯ",
    actionFeedSubtitle: "Одобряйте или отклоняйте новые идеи (статус pending). После одобрения лот появится в каталоге.",
    addNewLhBtn: "ДОБАВИТЬ ЛАЙФХАК",
    moderateApprove: "Одобрить",
    moderateReject: "Отклонить",
    moderationPending: "На модерации",
    verificationLog: "Журнал аудита:",
    verificationBtn: "Верифицировать гипотезу (+{spark} SPK, +{rep} REP)",
    verificationAlreadyDone: "Гипотеза полностью верифицирована",
    verificationEmpty: "Лента пуста. Нет неутвержденных гипотез на рынке.",

    // Add Lot Modal
    modalHeader: "НОВЫЙ ЛАЙФХАК (ПРЕ-МОДЕРАЦИЯ)",
    formTitle: "Название лайфхака:",
    formDesc: "Подробное описание и инструкция:",
    formCategory: "Категория актива:",
    generationBtnLoading: "Нейросеть рассчитывает оценки...",
    generationBtnNormal: "СГЕНЕРИРОВАТЬ ЭКСПЕРТИЗУ АГЕНТОВ & КОТИРОВКИ",
    modalWizardCritique: "Результаты экспертизы четырех агентов:",
    modalPricePrediction: "Рекомендованная ИИ стартовая цена:",
    modalSubmitBtn: "ОТПРАВИТЬ НА МОДЕРАЦИЮ",
    modalCancelBtn: "ОТМЕНА",

    // System Specs tab (Network Dashboard / Gas Grid / Miner)
    networkGridTitle: "Игровая механика SPK",
    gasTitle: "Симуляция активности (демо)",
    miningTabTitle: "Генератор SPK",
    validatorTitle: "Симулятор верификации",
    validatorSubtitle: "Демо-цикл: локальная «валидация» без блокчейна. Успех начисляет игровые SPK и репутацию REP.",
    nodeLabel: "Активная нода:",
    soundLabel: "Звуковые эффекты синта:",
    soundOn: "🔊 РЕТРО ЗВУК ВКЛ",
    soundOff: "🔇 БЕЗ ЗВУКА",
    progressLabel: "Прогресс валидации блоков:",
    runOracleBtnNormal: "ЗАПУСТИТЬ ОРАКУЛ ВАЛИДАЦИИ (+15 SPK)",
    runOracleBtnLoading: "Спецификация и расчет цепи...",
    validatorStatusReady: "Готов к запуску",
    validatorStatusMining: "Генерация...",
    terminalTitle: "L4-CONSOLE SECURE TERMINAL",
    terminalFooterBalance: "Баланс:",
    terminalFooterRep: "Репутация:",
    terminalFooterLink: "Режим: локальный прототип",

    // Toasts
    connectionError: "Не удалось отправить запрос на сервер",
    upgradeSuccess: "Лайфхак успешно эволюционировал до версии v{version}!",
    tradeSuccessBuy: "Куплено {amount} акций {title} за {cost} IQC",
    tradeSuccessSell: "Продано {amount} акций {title} за {cost} IQC",
    verificationSuccess: "Успешно верифицировано! Зачислено: +{spark} SPK, +{rep} REP",
    newHackAdded: "Лайфхак «{title}» отправлен на модерацию (стартовый курс {price} IQC).",
    saveSuccess: "Баланс Спарков и Репутация обновлены на сервере!"
  },
  EN: {
    // Header
    appName: "INTELLIGENCE SYNERGY",
    appSubtitle: "Autonomous catalog — no server, data stays in your browser",
    appVersionBadge: "OFFLINE",
    prototypeBanner: "Autonomous mode: runs in-browser (IndexedDB). IQC/SPK are play credits. AI via your Gemini key or demo.",
    autonomousBadge: "Autonomous",
    autonomousHint: "No backend: IndexedDB storage, local API router",
    settingsBtn: "Settings",
    settingsTitle: "Settings",
    settingsAutonomousDesc: "Data in IndexedDB. Pick AI source: demo (offline AI), in-browser model (WebGPU), or Gemini cloud from your device.",
    settingsAiProvider: "AI agent source",
    settingsSave: "Save",
    settingsSaved: "Saved",
    settingsGeminiKey: "Google Gemini API key",
    settingsGeminiPlaceholder: "API key from Google AI Studio",
    providerDemo: "Demo (no AI network)",
    providerDemoHint: "Built-in responses — instant, no model download",
    providerLocal: "Local LLM (WebLLM)",
    providerLocalHint: "~600 MB, WebGPU, browser cache, no server or Google",
    providerGemini: "Gemini cloud",
    providerGeminiHint: "Calls Google AI from your device — API key required",
    providerDemoActive: "Demo mode: template-based local scoring.",
    localLlmTitle: "In-browser model",
    localLlmDownload: "Download & load",
    localLlmReload: "Reload model",
    localLlmUnload: "Unload from memory",
    localLlmNoWebGpu: "WebGPU not available. Use Chrome or Edge 113+.",
    localLlmCacheHint: "First run downloads from Hugging Face; later runs use browser cache.",
    aiActivityIndex: "AI Activity Index",
    aiActivityValue: "Demo / WebLLM / Gemini",
    currentTrend: "Current Trend",
    walletBalance: "Balance",
    sparkPower: "Spark Power",
    reputation: "Reputation",
    shares: "Portfolio",
    tickerTapePrefix: "Idea feed",
    tickerTapeText: "🔥 AI agents score household lifehacks • 🌿 New ideas go through pre-moderation • ⚡ IQC simulation stays in this app only • 💰 Set GEMINI_API_KEY for live scores • Evolve ideas in Brainstorm",

    // Navigation Tabs
    tabMarket: "Catalog & simulation",
    tabBrainstorm: "AI Brainstorming",
    tabPortfolio: "My Portfolio",
    tabActionFeed: "Verification Feed",
    tabSystemSpecs: "SPK simulator",

    // Market / Left filter sidebar
    availableAssets: "Approved lifehacks:",
    lotsCount: "lots",
    outOf: "of",
    categoryLabel: "Category:",
    versionLabel: "Version:",
    searchLabel: "Search by keyword:",
    searchPlaceholder: "Search asset...",
    sortLabel: "Sort Assets By:",
    resetFilters: "RESET FILTERS & SORTING",
    noLotsFound: "No lots match selected options. Try resetting parameters.",
    youHaveShares: "Own: {amount} shs.",
    overallScore: "Grand Score:",

    // Sort options
    sortScoreDesc: "📋 Top AI Score First",
    sortTickerDesc: "📈 Unit Cost: High to Low (IQC ↓)",
    sortTickerAsc: "📉 Unit Cost: Low to High (IQC ↑)",
    sortVersionDesc: "🧬 Structure Level: Newest (v2+)",
    sortTitle: "📝 Alphabetical: Label (A-Z)",

    // Right Column: Asset Details Page
    author: "Asset Author",
    version: "Structure Version",
    techVn: "Verifications Count",
    techSf: "Safety Quotient",
    techDc: "Synthesis Difficulty",
    techFe: "Traffic Forks",
    techRavg: "Weighted Score",
    priceChartTitle: "Play ticker (IQC)",
    historyHour: "hour",
    historyPrice: "rate",
    critiqueTitle: "Neuro-Agent Expert Appraisals",
    pros: "Pros",
    cons: "Cons",
    summaryOpinion: "Concluding Verdict:",
    tradeDeskTitle: "Trading Dashboard",
    liquidFunds: "Cash Reserve Funds:",
    estimatedPrice: "Valuation Benchmark:",
    actionBuy: "ACQUIRE SHARES",
    actionSell: "SELL OFF SHARES",
    amountToTrade: "Acquisition volume:",
    insufficientFunds: "Insufficient funds remaining",
    insufficientShares: "Not enough shares to complete trade",
    notOwnedShares: "You own zero shares of this innovative lot",

    // Brainstorm tab (evolution)
    evolutionRoomTitle: "SYNERGETIC EVOLUTION ROOM v2",
    evolutionSelectHack: "Choose a model asset to evolve",
    evolutionEmptyList: "No innovative items available. Launch or submit a fresh draft in the verification timeline!",
    currentSpecs: "Current specs for v",
    upgradeInputs: "AI Intellectual Attachment",
    upgradeTitleLabel: "Evolved Custom Appellation (v{next}):",
    upgradeDescLabel: "Improved detailed documentation (v{next}):",
    upgradeScoreBonus: "AI Mutation Estimate Bonus:",
    upgradeNewPrice: "Re-calculated ticker rate:",
    applyUpgradeBtn: "ENGAGE AI MUTATION OVERHAUL",
    activeUpgradeSelect: "Please pick an asset from the lefthand bar to commence the brainstorming overhaul.",

    // Portfolio tab
    portfolioOverview: "Investment Portfolio Assessment",
    portfolioTotalValue: "Consolidated Net Wealth:",
    portfolioCash: "Liquid Reserves:",
    portfolioAssetsEst: "Innovative Share Equity:",
    portfolioHeaderTitle: "Your Active Innovation Portions",
    portfolioEmpty: "You currently possess no innovation stakes. Navigate to the marketplace to secure your initial positions!",
    portfolioSharesOwnedLabel: "Portfolio holdings:",
    portfolioCurrentTicker: "Market Ticker Price:",
    portfolioCostPrice: "Stake Value Weight:",

    // Action Feed / Verification tab
    actionFeedTitle: "PRE-MODERATION",
    actionFeedSubtitle: "Approve or reject new ideas (pending). Approved lots appear in the catalog.",
    addNewLhBtn: "ADD LIFEHACK",
    moderateApprove: "Approve",
    moderateReject: "Reject",
    moderationPending: "Pending review",
    verificationLog: "Verification Ledger:",
    verificationBtn: "Validate Hypothesis (+{spark} SPK, +{rep} REP)",
    verificationAlreadyDone: "Completely checked and proven in L2",
    verificationEmpty: "Timeline is empty. No peer drafts await appraisal.",

    // Add Lot Modal
    modalHeader: "NEW LIFEHACK (PRE-MODERATION)",
    formTitle: "Innovative Asset Name:",
    formDesc: "Operational scope & guidelines:",
    formCategory: "Intended Asset Class:",
    generationBtnLoading: "Deep generative matrix compiling ratings...",
    generationBtnNormal: "COMPILE AGENT ASSESSMENTS & TICKER MODEL",
    modalWizardCritique: "Quadratic consensus review outputs:",
    modalPricePrediction: "Synthetic standard initial price:",
    modalSubmitBtn: "SUBMIT FOR MODERATION",
    modalCancelBtn: "CANCEL",

    // System Specs tab (Network Dashboard / Gas Grid / Miner)
    networkGridTitle: "SPK game mechanics",
    gasTitle: "Activity simulation (demo)",
    miningTabTitle: "SPK Generator",
    validatorTitle: "Verification simulator",
    validatorSubtitle: "Demo loop only — no blockchain. Success awards play SPK and REP reputation.",
    nodeLabel: "Active Telemetry Cluster:",
    soundLabel: "Hardware audio synth feedback:",
    soundOn: "🔊 RETRO SYNTH ON",
    soundOff: "🔇 SILENT MODE",
    progressLabel: "Chain block confirmation progress:",
    runOracleBtnNormal: "SPIN UP VALIDATOR CLUSTER (+15 SPK)",
    runOracleBtnLoading: "Broadcasting commitment details...",
    validatorStatusReady: "Ready to launch",
    validatorStatusMining: "Generating...",
    terminalTitle: "L4-CONSOLE SECURE TERMINAL",
    terminalFooterBalance: "Balance:",
    terminalFooterRep: "Reputation:",
    terminalFooterLink: "Mode: local prototype",

    // Toasts
    connectionError: "Could not link with central coordinator",
    upgradeSuccess: "Innovation evolved up to version v{version}!",
    tradeSuccessBuy: "Acquired {amount} shares of {title} for {cost} IQC",
    tradeSuccessSell: "Disposed {amount} shares of {title} for {cost} IQC",
    verificationSuccess: "Successfully authorized! Added: +{spark} SPK, +{rep} REP",
    newHackAdded: "«{title}» submitted for moderation (starting price {price} IQC).",
    saveSuccess: "Consensus variables cached on remote host!"
  }
};

export const translateCategory = (cat: string, lang: Language): string => {
  if (lang === "RU") return cat;
  const mappings: Record<string, string> = {
    "Все": "All",
    "Организация пространства": "Space Organization",
    "Кухня и Еда": "Kitchen & Food",
    "Дом и Сад": "Home & Garden",
    "Финансы": "Finance",
    "Экология": "Ecology",
    "Тайм-менеджмент": "Time Management",
    "Лайфхаки": "Lifehacks"
  };
  return mappings[cat] || cat;
};

export const TRANSLATED_HACKS: Record<
  string,
  Record<
    Language,
    {
      title: string;
      description: string;
      tech_wizard?: string;
      eco_optimist?: string;
      budget_master?: string;
      time_saver?: string;
      summary?: string;
    }
  >
> = {
  "lh-1": {
    RU: {
      title: "Органайзер кабелей из картонных втулок",
      description: "Вместо покупки пластиковых стяжек, разместите картонные втулки от рулонов в коробке из-под обуви вертикально. Сложите каждый кабель аккуратной гармошкой и вставьте в отдельную втулку. Это полностью решает проблему запутанных проводов.",
      tech_wizard: "В этом мало хайтека, но идея понятна. Было бы лучше добавить маркированные RFID-метки на каждую втулку для мгновенного поиска нужного провода по приложению.",
      eco_optimist: "Абсолютный триумф апсайклинга! Картон разлагается, обувная коробка получает вторую жизнь. Предотвращает покупку пластиковых органайзеров, снижая углеродный след.",
      budget_master: "Экономия до 3000 рублей на профессиональных кабельных организаторах. Себестоимость — ровно 0 рублей. Мои овации финансовой мудрости автора!",
      time_saver: "Экономит 5-10 минут каждый раз, когда вам срочно нужен зарядник. Теперь вы не распутываете огромный клубок проводов, а достаете нужный за 2 секунды.",
      summary: "Прекрасный бюджетный и экологичный выбор для повседневной организации. Рекомендуется любителям бережливого потребления и порядка."
    },
    EN: {
      title: "Cardboard tube cable organizer",
      description: "Avoid buying plastic cable clips and organizer bundles. Place empty toilet paper or kitchen towel sleeves vertically in a reusable shoe box. Fold your cables and slide them into separate sleeves. Tangled cords are forever resolved, with 100% recycling.",
      tech_wizard: "There is little high-tech here, but the core concept is sound. Adding color-coded QR codes or adhesive labels on each tube for digital mapping would optimize physical discovery.",
      eco_optimist: "A flawless model of upcycling! Cardboard paper is entirely biodegradable and shoes box receives second life. Halts new plastic utility manufacturing, reducing overall footprint.",
      budget_master: "Saves up to $40 on professional wiring grids. Prime costs is exactly $0. Absolute applause to the author's financial and economic ingenuity.",
      time_saver: "Preserves 5-10 minutes of critical focus each time a dedicated cable is needed. Avoid untangling massive wire knots with instant access.",
      summary: "Superb minimalist and ecological selection for daily house workspace arrangement. Recommended for practitioners of daily lean living."
    }
  },
  "lh-2": {
    RU: {
      title: "Охлаждающий картридж из губки и соли",
      description: "Пропитайте обычную кухонную губку водой, заверните во влагостойкий zip-пакет и заморозьте. Соль, добавленная в воду (1 ст. ложка), замедляет таяние. Вы получаете герметичный, гибкий хладоэлемент для сумки-холодильника.",
      tech_wizard: "Умное физико-химическое решение. Соль действительно понижает температуру плавления льда, обеспечивая стабильную отдачу холода.",
      eco_optimist: "Многоразовый элемент без токсичных синтетических гелей. Используется простая кухонная утварь и бытовые ингредиенты.",
      budget_master: "Отличная замена покупным коммерческим аккумуляторам холода. Экономит ваши деньги перед каждой поездкой на пикник.",
      time_saver: "Подготовка занимает буквально пару минут. Просто залить водой и бросить в морозилку.",
      summary: "Отличное прагматичное решение для сохранения свежести продуктов без лишних трат."
    },
    EN: {
      title: "Sponge & salt cooling cartridge",
      description: "Soak a common kitchen sponge in water, place it inside a tight ziploc pouch, and freeze. Mixing one tablespoon of salt slows the melting transition. Get a clean, pliable, mess-free cold gel replacement for cooler backpacks.",
      tech_wizard: "Great physical-chemistry setup. Salt lowers thermal freezing point of water, stabilizing cold emission. Standard sponge cell structures encapsulate liquid perfectly.",
      eco_optimist: "Reusable solution using simple water and non-toxic sodium chloride. Prevents purchasing artificial chemical cooling elements.",
      budget_master: "Exceptional substitution for commercial ice packs. Realizes 95% budget reductions for picnic preparation.",
      time_saver: "Pre-freezing takes identical duration, while active container packing is done in mere seconds.",
      summary: "Brilliant proactive solution for keeping products fresh during remote trips with zero overhead. Smart and useful."
    }
  },
  "lh-3": {
    RU: {
      title: "Капельный автополив через нитяной жгут",
      description: "Для полива цветов во время отпуска установите пятилитровую бутыль с водой выше уровня горшков с растениями. Скрутите жгут из шерстяных ниток или хлопчатобумажного шнура. Один конец опустите на дно бутыли, а второй закрепите в почве комнатного растения.",
      tech_wizard: "Физика капилляров в действии. Очень надежный пассивный механизм подачи воды без риска затопления почвы.",
      eco_optimist: "Полностью экологичный автополив без электричества и батареек. Пятилитровая емкость получает второе рождение.",
      budget_master: "Прекрасная альтернатива дорогим автоматизированным капельным системам. Сохранит финансы любителей комнатной флоры.",
      time_saver: "Позволяет спокойно уехать на 2 недели не боясь за цветы. Экономит часы ручной заботы.",
      summary: "Надежный пассивный инженерный хак для защиты комнатных растений в ваше отсутствие."
    },
    EN: {
      title: "Capillary wick auto-irrigation",
      description: "For automated vacation plant care, place a 5L container filled with water on a slightly elevated surface. Braid a dense rope from woolen or cotton yarn wicks. Immerse one end in the vessel, and insert the other into the ground.",
      tech_wizard: "Pure capillary physics. High reliability passive water transport mechanism. Fine-tuning yarn thickness regulates supply.",
      eco_optimist: "Fully eco-conscious. Does not require active wiring or standard disposable batteries. Uses municipal waste water vessels.",
      budget_master: "Costless alternative to micro-sprinkler installations or luxury drip timers. Saves home flora budgets.",
      time_saver: "Permits departing for up to 14 days without risking flower damage. Saves hours of repetitive plant care.",
      summary: "Dependable passive engineering layout for secure room flora preservation during absence."
    }
  }
};

export const getHackTitle = (lh: { id: string; title: string }, lang: Language): string => {
  const trans = TRANSLATED_HACKS[lh.id];
  if (trans && trans[lang]) return trans[lang].title;
  return lh.title;
};

export const getHackDesc = (lh: { id: string; description: string }, lang: Language): string => {
  const trans = TRANSLATED_HACKS[lh.id];
  if (trans && trans[lang]) return trans[lang].description;
  return lh.description;
};

export const getHackEvaluation = (
  lh: { id: string; evaluations: any },
  agentKey: 'tech_wizard' | 'eco_optimist' | 'budget_master' | 'time_saver' | 'summary',
  lang: Language
): string => {
  const trans = TRANSLATED_HACKS[lh.id];
  if (trans && trans[lang] && trans[lang][agentKey]) {
    return trans[lang][agentKey]!;
  }
  // fallback to raw default evaluated properties
  if (agentKey === 'summary') {
    return lh.evaluations.summary;
  }
  return lh.evaluations[agentKey]?.critique || "";
};


