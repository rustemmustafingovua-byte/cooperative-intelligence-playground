export const mockEvaluate = (title: string, desc: string) => ({
  tech_wizard: {
    score: Math.floor(65 + Math.random() * 30),
    critique: `Лайфхак «${title}» — практичная идея. Можно упростить реализацию дешёвыми датчиками или автоматизацией.`,
    pro: "Высокая применимость в быту.",
    con: "Требует базовых навыков.",
  },
  eco_optimist: {
    score: Math.floor(70 + Math.random() * 25),
    critique: "Хороший пример повторного использования материалов.",
    pro: "Снижение отходов.",
    con: "Не все материалы экологичны.",
  },
  budget_master: {
    score: Math.floor(75 + Math.random() * 20),
    critique: "Экономия заметная — почти без затрат.",
    pro: "Низкий бюджет.",
    con: "Может служить меньше заводского аналога.",
  },
  time_saver: {
    score: Math.floor(60 + Math.random() * 35),
    critique: "Экономит рутину, но настройка займёт время.",
    pro: "Меньше ежедневной суеты.",
    con: "Первичная сборка.",
  },
  summary: `«${title}» — сбалансированное бытовое решение. ${desc.slice(0, 80)}...`,
  market_ticker: (50 + Math.random() * 50).toFixed(2),
});

export const mockBrainstorm = (title: string, baseDesc: string, message: string) => ({
  dialogue: [
    { agent: "БюджетОптима", text: `Для «${message}» снизим себестоимость подручными материалами.` },
    { agent: "БытТек", text: "Добавим простую маркировку или QR для навигации." },
    { agent: "ЭкоСбережение", text: "Используем вторсырьё — без лишних покупок." },
    { agent: "ТаймХакер", text: "Разместим на уровне глаз — доступ за 2 секунды." },
  ],
  upgradedTitle: `Улучшенный: ${title}`,
  upgradedDescription: `${baseDesc}\n\n[АГЕНТЫ]: ${message}\n1. Нулевой бюджет.\n2. Быстрый доступ.\n3. Модульная сборка.`,
  innovationScore: Math.floor(80 + Math.random() * 20),
  newValue: Math.floor(120 + Math.random() * 100),
});

export const mockGenerateHack = (keyword?: string) => {
  const keys = ["кухня", "кабели", "пластик", "гараж", "время", "цветы"];
  const activeKey = keyword || keys[Math.floor(Math.random() * keys.length)];
  return {
    title: `Идея: ${activeKey}`,
    description: `Бытовой лайфхак в сфере «${activeKey}»: используйте подручные материалы, чтобы сэкономить время и деньги. Проверьте на малых масштабах перед постоянным внедрением.`,
    category: activeKey === "кухня" ? "Кухня и Еда" : "Организация пространства",
  };
};

export const mockParseVoiceDraft = (transcript: string) => {
  const title = transcript.slice(0, 60).trim() + (transcript.length > 60 ? "…" : "");
  return {
    title: title || "Голосовая идея",
    description: transcript,
    category: "Дом и Быт",
    evaluations: mockEvaluate(title || "Идея", transcript),
  };
};
