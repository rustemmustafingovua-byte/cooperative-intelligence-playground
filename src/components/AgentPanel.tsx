import React from "react";
import { Cpu, Leaf, Wallet, Zap, BrainCircuit } from "lucide-react";
import { Language } from "../lib/translations";

interface AgentPanelProps {
  lang: Language;
}

export default function AgentPanel({ lang }: AgentPanelProps) {
  const agentsList = [
    {
      id: "tech_wizard",
      avatar: "🤖",
      scoreWeight: lang === "RU" ? "Вес: 25%" : "Weight: 25%",
      approvedCount: 142
    },
    {
      id: "eco_optimist",
      avatar: "🌿",
      scoreWeight: lang === "RU" ? "Вес: 25%" : "Weight: 25%",
      approvedCount: 96
    },
    {
      id: "budget_master",
      avatar: "💰",
      scoreWeight: lang === "RU" ? "Вес: 25%" : "Weight: 25%",
      approvedCount: 178
    },
    {
      id: "time_saver",
      avatar: "⚡",
      scoreWeight: lang === "RU" ? "Вес: 25%" : "Weight: 25%",
      approvedCount: 121
    }
  ];

  const getAgentProps = (id: string) => {
    if (lang === "RU") {
      switch (id) {
        case "tech_wizard":
          return { 
            name: "БытТек", 
            title: "Тех-Гуру", 
            desc: "Специалист по домашней инженерии, бытовой физике и смарт-автоматизации. Оценивает сложность сборки и технологическую долговечность." 
          };
        case "eco_optimist":
          return { 
            name: "ЭкоСбережение", 
            title: "Зеленый Аудитор", 
            desc: "Проводник концепта Zero-Waste и устойчивого потребления. Жестко снижает баллы за использование пластика и ценит натуральные материалы." 
          };
        case "budget_master":
          return { 
            name: "БюджетОптима", 
            title: "Финансовый Консультант", 
            desc: "Максимизирует экономический выхлоп от идей. Сравнивает стоимость самостоятельного изготовления с рыночными аналогами." 
          };
        case "time_saver":
          return { 
            name: "ТаймХакер", 
            title: "Эксперт по фокусу", 
            desc: "Снайпер эффективности. Проверяет, сколько драгоценных секунд или минут сохраняет идея в повседневной рутине." 
          };
      }
    } else {
      switch (id) {
        case "tech_wizard":
          return { 
            name: "TechWizard", 
            title: "Tech-Physics Expert", 
            desc: "Specialist in household mechanical engineering, basic physics, and smart automation. Calculates complexity and material integrity." 
          };
        case "eco_optimist":
          return { 
            name: "EcoOptimizer", 
            title: "Sustainability Auditor", 
            desc: "Advocate of Zero-Waste workflows and circular designs. Heavily penalizes synthetic single-use plastics and evaluates biodegradable sourcing." 
          };
        case "budget_master":
          return { 
            name: "BudgetMaster", 
            title: "Finance & Cost Lead", 
            desc: "Strict yield maximization auditor. Compares physical project build costs directly with corresponding offline commercial products." 
          };
        case "time_saver":
          return { 
            name: "TimeSaver", 
            title: "Efficiency Consultant", 
            desc: "Throughput optimizer. Audits exact hours or seconds saved during frequent chores or automated routines." 
          };
      }
    }
    return { name: "", title: "", desc: "" };
  };

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-3xl p-6 shadow-xl relative z-10">
      <div className="flex items-center space-x-3 mb-5">
        <div className="p-2 bg-indigo-500/10 text-indigo-300 rounded-xl border border-indigo-500/20">
          <BrainCircuit className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display font-medium text-white text-lg">
            {lang === "RU" ? "Коллегия Экспертов ИИ" : "AI Board of Experts"}
          </h2>
          <p className="text-xs text-slate-400">
            {lang === "RU" ? "Формируют коллективный разум оценки активов" : "Formulate underlying consensus matrix for pricing assets"}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {agentsList.map((agent) => {
          const props = getAgentProps(agent.id);
          return (
            <div
              key={agent.id}
              className="p-4 bg-white/5 rounded-2xl border border-white/10 transition-all hover:bg-white/10 hover:border-white/20 shadow-md"
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center space-x-2.5">
                  <span className="text-2xl" role="img" aria-label={props.name}>
                    {agent.avatar}
                  </span>
                  <div>
                    <h3 className="font-sans font-semibold text-[13.5px] text-white">
                      {props.name}
                    </h3>
                    <p className="text-[10px] text-slate-400 font-mono tracking-tight">
                      {props.title}
                    </p>
                  </div>
                </div>
                <span className="text-[9.5px] font-mono font-medium px-2 py-0.5 rounded-full bg-black/30 border border-white/5 text-slate-300">
                  {agent.scoreWeight}
                </span>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed font-sans mt-2">
                {props.desc}
              </p>

              <div className="mt-3 pt-2.5 border-t border-white/5 flex justify-between items-center text-[10.5px] font-mono">
                <span className="text-slate-500">
                  {lang === "RU" ? "Проверено патентов:" : "Audited patents:"}
                </span>
                <span className="text-slate-300 font-semibold font-mono">
                  {agent.approvedCount}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 p-3.5 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-xs text-indigo-305 leading-normal">
        💡 <strong className="text-white">{lang === "RU" ? "Инструкция:" : "How it works:"}</strong>{" "}
        {lang === "RU" 
          ? "Каждый новый лайфхак моментально проходит крауд-оценку у ИИ-агентов. Средний балл задает стартовую цену акции на бирже. Вы можете штурмовать лайфхаки вместе с ними в Мозговом Штурме, чтобы выпустить версию-2, повысив общую ценность до ультимативного уровня!"
          : "Every new lifehack undergoes instant crowd-auditing by AI agents. The average baseline rating defines the launching token ticker price. Brainstorm with them in the upgrade room to generate state mutations (v2) for supreme yields!"}
      </div>
    </div>
  );
}
