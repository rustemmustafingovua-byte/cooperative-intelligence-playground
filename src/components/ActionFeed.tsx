import React, { useState, useEffect } from "react";
import { Lifehack } from "../types";
import { Language, TRANSLATIONS, getHackTitle, getHackDesc, translateCategory } from "../lib/translations";
import { 
  Smartphone, Sparkles, Mic, MicOff, Check, ArrowRight, Play, Star, X, 
  RotateCcw, Award, ShieldCheck, Cpu, Volume2, Coins, ChevronRight 
} from "lucide-react";

interface ActionFeedProps {
  lifehacks: Lifehack[];
  pendingLifehacks?: Lifehack[];
  balance: number;
  onModerate?: (hackId: string, action: "approve" | "reject") => void;
  onUpdateBalanceAndRep: (addSpark: number, addRep: number) => void;
  onAddNewHack: (title: string, description: string, category: string, evaluations: any) => Promise<boolean>;
  lang: Language;
}

export default function ActionFeed({ 
  lifehacks,
  pendingLifehacks = [],
  balance, 
  onModerate,
  onUpdateBalanceAndRep,
  onAddNewHack,
  lang
}: ActionFeedProps) {
  const t = TRANSLATIONS[lang];
  
  const [activeSubTab, setActiveSubTab] = useState<"swipe" | "voice">("swipe");
  
  // SWIPE FEED STATE
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [markedFavorite, setMarkedFavorite] = useState<string[]>([]);
  const [activeGuideHack, setActiveGuideHack] = useState<Lifehack | null>(null);
  const [guideStep, setGuideStep] = useState<number>(1);
  const [payoutClaimed, setPayoutClaimed] = useState<boolean>(false);
  const [systemLogs, setSystemLogs] = useState<string[]>([]);
  
  // VOICE STATE
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordTime, setRecordTime] = useState<number>(0);
  const [selectedVoicePreset, setSelectedVoicePreset] = useState<number>(0);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string>("");
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [recognition, setRecognition] = useState<any>(null);

  const rotatedHacks = lifehacks.length > 0 ? lifehacks : [];
  const currentFeedHack = rotatedHacks[currentIndex % rotatedHacks.length];

  // Voice presets for rapid simulation of speech
  const voicePresets = lang === "RU" ? [
    {
      label: "Баночки для специй под шкаф",
      transcript: "Слушай, запиши идею. Вместо того, чтобы занимать всю столешницу баночками для специй, мы приклеиваем их металлические крышки суперклеем к нижней поверхности подвесного шкафа. Сами банки просто закручиваем снизу вверх. Это супер экономит пространство на кухне и облегчает поиск!",
      category: "Кухня и Еда"
    },
    {
      label: "Маркер уровня для бутылки воды",
      transcript: "Быстрый хак для здоровья. Нарисуйте на пятилитровой бутылке воды маркерные полосы по часам: девять утра, двенадцать дня, три дня, шесть вечера. Это гарантирует, что вы выпиваете дневную норму жидкости равномерно без калькуляторов.",
      category: "Быт и Дом"
    },
    {
      label: "Ключница из старых деталей конструктора",
      transcript: "Крутая идея для прихожей. Прикрутите длинную плоскую пластину Лего на стену. А на каждое кольцо для ключей наденьте по маленькому кирпичику с отверстием. Теперь при входе домой вы просто защелкиваете ключи на пластину. Выглядит свежо, детали копеечные или валяются повсюду.",
      category: "Быт и Дом"
    }
  ] : [
    {
      label: "Hanging Cabinet Spice Caps",
      transcript: "Listen, write down a design idea. Instead of occupying kitchen boards with spice jars, we glue their steel screw-on caps under the wall cabinets with high tensile adhesive. Jars are simply twisted vertically into place. Drastically opens up counter room!",
      category: "Kitchen & Food"
    },
    {
      label: "Permanent Hourly Water Monitor",
      transcript: "Rapid health lifehack. Write permanent hourly progress stripes directly on a 5-Liter water container: 9 AM, 12 PM, 3 PM, 6 PM. Solves daily hydration targeting smoothly, with zero digital distractions or calculators.",
      category: "Living & Household"
    },
    {
      label: "Hallway Lego Toy Key Hanger",
      transcript: "Neat key holder. Bolt a flat toy Lego baseplate onto your entryway wall. Hook individual tiny bricks to your keychains. When walking home, snap keychains cleanly onto the wall grid. High tactile discovery!",
      category: "Living & Household"
    }
  ];

  // Sync voice preset transcript
  useEffect(() => {
    if (voicePresets[selectedVoicePreset]) {
      setVoiceTranscript(voicePresets[selectedVoicePreset].transcript);
    }
  }, [selectedVoicePreset, lang]);

  // Speech Recognition API initialization
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = lang === "RU" ? "ru-RU" : "en-US";
      
      rec.onresult = (event: any) => {
        let finalTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + " ";
          }
        }
        if (finalTranscript) {
          setVoiceTranscript((prev) => {
            const cleanPrev = prev.trim();
            const cleanFinal = finalTranscript.trim();
            if (cleanPrev.endsWith(cleanFinal)) return prev;
            return cleanPrev ? `${cleanPrev} ${cleanFinal}` : cleanFinal;
          });
        }
      };

      rec.onerror = (e: any) => {
        console.error("Speech Recognition Error:", e);
      };

      setRecognition(rec);
    }
  }, [lang]);

  // Timer for voice recording simulation
  useEffect(() => {
    let interval: any;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordTime((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordTime(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const handleSwipe = (direction: "left" | "right") => {
    if (direction === "right" && currentFeedHack) {
      if (!markedFavorite.includes(currentFeedHack.id)) {
        setMarkedFavorite((prev) => [...prev, currentFeedHack.id]);
      }
    }
    // Stagger to next card
    setCurrentIndex((prev) => prev + 1);
    setActiveGuideHack(null);
    setPayoutClaimed(false);
  };

  const startGuide = () => {
    if (!currentFeedHack) return;
    setActiveGuideHack(currentFeedHack);
    setGuideStep(1);
    setPayoutClaimed(false);
    setSystemLogs(
      lang === "RU" ? [
        "🔋 Инициализация интерактивного GPS-навигатора...",
        "🛡️ Подключение Guardrails физической безопасности...",
      ] : [
        "🔋 Booting interactive GPS DIY localizer...",
        "🛡️ Linking physical safety guardrail protocol thresholds...",
      ]
    );
  };

  const nextStep = () => {
    if (guideStep < 3) {
      setGuideStep((prev) => prev + 1);
      const stepsExtraLogs = lang === "RU" ? [
        "📦 Декомпозиция шагов пройдена. Подготовка инструментов.",
        "📱 Ожидание подтверждения акселерометром смартфона...",
        "⚡ Замеряем время выполнения операции..."
      ] : [
        "📦 Finished process decomposition. Sourcing offline tools.",
        "📱 Awaiting acceleration feedback from smartphone gyro...",
        "⚡ Registering active assembly duration metrics..."
      ];
      setSystemLogs((prev) => [...prev, stepsExtraLogs[guideStep - 1]]);
    }
  };

  const executeProof = () => {
    if (!activeGuideHack || payoutClaimed) return;
    setPayoutClaimed(true);
    
    const payoutRep = 8;
    const payoutSpark = 15;
    
    const payoutExtraLogs = lang === "RU" ? [
      "🤖 Запуск ИИ-анализа фотографии на deepfake...",
      "🔍 Хэширование медиа-файлов в распределенный реестр...",
      `🎉 Proof-of-Execution пройден! Зачислено: +${payoutSpark} SPK, +${payoutRep} Репутации!`
    ] : [
      "🤖 Launching image deepfake neural filter...",
      "🔍 Hashing media elements onto distributed verification logs...",
      `🎉 Proof-of-Execution valid! Dispatched: +${payoutSpark} SPK, +${payoutRep} Reputation!`
    ];

    setSystemLogs((prev) => [
      ...prev,
      ...payoutExtraLogs
    ]);
    
    onUpdateBalanceAndRep(payoutSpark, payoutRep);
  };

  const startRecordingAudio = async () => {
    setAudioChunks([]);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          setAudioChunks((prev) => [...prev, event.data]);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      
      if (recognition) {
        try {
          recognition.start();
        } catch (e) {}
      }
      setIsRecording(true);
    } catch (err) {
      console.error("Failed to access microphone:", err);
      // Fallback: just simulated recording timer
      setIsRecording(true);
    }
  };

  const stopRecordingAudio = () => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      try {
        mediaRecorder.stop();
      } catch (e) {}
    }
    if (recognition) {
      try {
        recognition.stop();
      } catch (e) {}
    }
    setIsRecording(false);
    setMediaRecorder(null);
  };

  const handleToggleRecording = () => {
    if (isRecording) {
      stopRecordingAudio();
    } else {
      startRecordingAudio();
    }
  };

  const handleParseSpeechDraft = async () => {
    if (!voiceTranscript.trim()) {
      alert(lang === "RU" ? "Пожалуйста, введите или надиктуйте текст идеи." : "Please enter or dictate idea text.");
      return;
    }

    setIsParsing(true);
    try {
      // If we have recorded actual audio in audioChunks, we can optionally transcribe it on the backend,
      // but browser Web Speech API recognition is preferred and already populated voiceTranscript.
      const res = await fetch("/api/gemini/parse-voice-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: voiceTranscript,
          lang: lang
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        alert(lang === "RU" 
          ? `Ошибка ИИ-анализа: ${errData.error || "Неизвестная ошибка"}` 
          : `AI Parsing error: ${errData.error || "Unknown error"}`);
        return;
      }

      const parsedResult = await res.json();
      
      const success = await onAddNewHack(
        parsedResult.title,
        parsedResult.description,
        parsedResult.category,
        parsedResult.evaluations
      );
      
      if (success) {
        setVoiceTranscript("");
        setActiveSubTab("swipe");
        setCurrentIndex(0); 
      }
      
    } catch (err) {
      console.error("Failed parsing voice draft:", err);
      alert(lang === "RU" ? "Ошибка подключения при анализе идеи." : "Connection error during idea parsing.");
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-3xl p-6 shadow-xl relative overflow-hidden">
      {pendingLifehacks.length > 0 && onModerate && (
        <div className="mb-6 p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5">
          <h3 className="text-sm font-semibold text-amber-200 mb-1">{t.actionFeedTitle}</h3>
          <p className="text-[10px] text-slate-400 mb-3">{t.actionFeedSubtitle}</p>
          <ul className="space-y-2">
            {pendingLifehacks.map((lh) => (
              <li key={lh.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-black/30 border border-white/10">
                <div>
                  <span className="text-xs font-medium text-white block">{getHackTitle(lh, lang)}</span>
                  <span className="text-[9px] font-mono text-amber-400">{t.moderationPending}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onModerate(lh.id, "approve")}
                    className="px-3 py-1.5 text-[10px] font-bold rounded-lg bg-emerald-500 text-white cursor-pointer"
                  >
                    {t.moderateApprove}
                  </button>
                  <button
                    type="button"
                    onClick={() => onModerate(lh.id, "reject")}
                    className="px-3 py-1.5 text-[10px] font-bold rounded-lg bg-rose-500/80 text-white cursor-pointer"
                  >
                    {t.moderateReject}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-pink-500/10 text-pink-300 rounded-xl border border-pink-500/20">
            <Smartphone className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-lg text-white">
              {lang === "RU" ? "Мобильное Приполнение (Симулятор)" : "Mobile Companion UI (Smartphone Mock)"}
            </h2>
            <p className="text-xs text-slate-400">
              {lang === "RU" ? "Интерактивный свайп, диктовка и верификация Proof-of-Execution" : "Tactile swipe, dictation inputs, and Proof-of-Execution confirmations"}
            </p>
          </div>
        </div>

        {/* Sub-Tabs toggling inside smartphone */}
        <div className="flex bg-black/40 p-1 rounded-xl border border-white/5">
          <button
            onClick={() => setActiveSubTab("swipe")}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium tracking-wide transition-all cursor-pointer ${
              activeSubTab === "swipe" 
                ? "bg-pink-500 text-white shadow-md font-bold" 
                : "text-slate-400 hover:text-white"
            }`}
          >
            {lang === "RU" ? "Лента Действия" : "Action Feed Flow"}
          </button>
          <button
            onClick={() => setActiveSubTab("voice")}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium tracking-wide transition-all cursor-pointer ${
              activeSubTab === "voice" 
                ? "bg-pink-500 text-white shadow-md font-bold" 
                : "text-slate-400 hover:text-white"
            }`}
          >
            {lang === "RU" ? "Записать Голосом" : "Speech Dictator"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side: Chassis of the Smartphone client */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="w-[305px] h-[585px] bg-slate-950 rounded-[40px] border-[7px] border-slate-800 shadow-2xl relative p-3 flex flex-col justify-between overflow-hidden ring-1 ring-white/10">
            {/* Camera Speaker notch hole */}
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 h-4.5 w-28 bg-slate-800 rounded-b-2xl z-50 flex items-center justify-center">
              <div className="w-12 h-1 bg-black rounded-full" />
            </div>

            {/* Simulated Phone Bar details */}
            <div className="flex justify-between items-center text-[9.5px] font-mono text-slate-400 px-3 pt-4 mb-2 select-none">
              <span>9:41 AM</span>
              <div className="flex items-center space-x-1.5">
                <Volume2 className="w-3 h-3 text-emerald-450 animate-pulse" />
                <span className="text-[8.5px] text-emerald-400 font-bold bg-emerald-500/10 px-1 rounded">SPK LIVE</span>
              </div>
            </div>

            {/* Inner viewport screen */}
            <div className="flex-1 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 rounded-[28px] p-3 flex flex-col justify-between overflow-hidden border border-white/5 relative">
              
              {/* SWIPE TAB ENGINE */}
              {activeSubTab === "swipe" && currentFeedHack && (
                <div className="flex-1 flex flex-col justify-between h-full">
                  {!activeGuideHack ? (
                    <div className="flex-1 flex flex-col justify-between h-full space-y-3">
                      
                      {/* Category Badge & Favorited Count indicator */}
                      <div className="flex justify-between items-center">
                        <span className="text-[8.5px] font-mono uppercase bg-pink-500/20 text-pink-300 px-2 py-0.5 rounded border border-pink-500/10">
                          {translateCategory(currentFeedHack.category, lang)}
                        </span>
                        <div className="flex items-center space-x-1 text-amber-400 text-[10px] font-mono">
                          <Star className="w-3.5 h-3.5 fill-amber-300" />
                          <span>
                            {markedFavorite.includes(currentFeedHack.id) 
                              ? (lang === "RU" ? "В избранном" : "Favored") 
                              : (lang === "RU" ? "Пролистать" : "Pass Over")}
                          </span>
                        </div>
                      </div>

                      {/* Swipable Card Body representation */}
                      <div className="flex-1 bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between shadow-xl backdrop-blur-md relative overflow-hidden group">
                        <div className="absolute inset-0 bg-gradient-to-tr from-pink-500/5 to-indigo-500/5 opacity-50 group-hover:opacity-100 transition-opacity" />
                        
                        <div className="relative z-10 space-y-2">
                          <span className="text-[8px] font-mono text-slate-500 block uppercase">
                            {lang === "RU" ? "Идея для тестирования" : "Concept Under Verification"}
                          </span>
                          <h4 className="text-xs font-semibold text-white leading-tight font-sans text-left">
                            {getHackTitle(currentFeedHack, lang)}
                          </h4>
                          <p className="text-[10.5px] text-slate-400 leading-relaxed max-h-[140px] overflow-y-auto font-sans pr-1 text-left">
                            {getHackDesc(currentFeedHack, lang)}
                          </p>
                        </div>

                        {/* Author/Rep metrics on Card */}
                        <div className="pt-3.5 border-t border-white/5 relative z-10 flex justify-between items-center text-[9.5px] font-mono">
                          <span className="text-slate-400">{lang === "RU" ? "Рейтинг:" : "AI Rating:"}</span>
                          <span className="text-emerald-400 font-bold">{currentFeedHack.ravg ? currentFeedHack.ravg.toFixed(1) : "8.0"}/10</span>
                        </div>
                      </div>

                      {/* Call to Actions Swipe Bar */}
                      <div className="space-y-2.5">
                        <button
                          onClick={startGuide}
                          className="w-full py-2 bg-gradient-to-r from-pink-500 to-indigo-600 hover:opacity-90 active:scale-95 text-white font-bold text-[10.5px] rounded-xl flex items-center justify-center gap-1 shadow-md cursor-pointer transition-all animate-pulse"
                        >
                          <Play className="w-3.5 h-3.5 fill-white" />
                          {lang === "RU" ? "Создать шаг за шагом" : "Launch Guided Steps"}
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => handleSwipe("left")}
                            className="py-1.5 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border border-rose-500/20 rounded-xl flex items-center justify-center space-x-1 text-[10px] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{lang === "RU" ? "Пропустить" : "Skip"}</span>
                          </button>
                          <button
                            onClick={() => handleSwipe("right")}
                            className="py-1.5 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/20 rounded-xl flex items-center justify-center space-x-1 text-[10px] cursor-pointer"
                          >
                            <Star className="w-3.5 h-3.5" />
                            <span>{lang === "RU" ? "Избранное" : "Favorite"}</span>
                          </button>
                        </div>
                      </div>

                    </div>
                  ) : (
                    /* Step by Step Execution guide view inside phone */
                    <div className="flex-1 flex flex-col justify-between h-full space-y-3.5 text-left">
                      <div className="flex justify-between items-center pb-2 border-b border-b-white/5">
                        <span className="text-[8px] font-mono uppercase text-pink-300 bg-pink-500/10 px-1.5 rounded">
                          {lang === "RU" ? "Интерактивный Гайд" : "Guided Walkthrough"}
                        </span>
                        <button 
                          onClick={() => setActiveGuideHack(null)}
                          className="text-slate-500 hover:text-white text-xs"
                        >
                          {lang === "RU" ? "Выйти" : "Exit"}
                        </button>
                      </div>

                      <div className="space-y-2">
                        <h4 className="text-[10.5px] font-semibold text-white leading-snug">
                          {getHackTitle(activeGuideHack, lang)}
                        </h4>
                        <div className="flex items-center space-x-1">
                          {[1, 2, 3].map((step) => (
                            <div 
                              key={step} 
                              className={`flex-1 h-1.5 rounded-full transition-all ${
                                step <= guideStep ? "bg-pink-500" : "bg-white/10"
                              }`} 
                            />
                          ))}
                        </div>
                      </div>

                      {/* Step card descriptions dynamic */}
                      <div className="flex-1 bg-white/5 border border-white/5 rounded-2xl p-3.5 font-sans relative">
                        {guideStep === 1 && (
                          <div className="space-y-1">
                            <h5 className="text-[11px] font-bold text-pink-300 font-mono">
                              {lang === "RU" ? "ШАГ 1: Сбор заготовок" : "STEP 1: Gathering elements"}
                            </h5>
                            <p className="text-[10.5px] text-slate-355 leading-relaxed font-sans mt-1">
                              {lang === "RU" 
                                ? "Соберите все ключевые ресурсы. Нам понадобятся подручные элементы, описанные в концепте автора. Проверьте чистоту деталей."
                                : "Collect all primary components. We will require simple offline resources. Confirm structural safety."}
                            </p>
                          </div>
                        )}
                        {guideStep === 2 && (
                          <div className="space-y-1">
                            <h5 className="text-[11px] font-bold text-pink-300 font-mono">
                              {lang === "RU" ? "ШАГ 2: Сопряжение узлов" : "STEP 2: Structural attachment"}
                            </h5>
                            <p className="text-[10.5px] text-slate-355 leading-relaxed font-sans mt-1">
                              {lang === "RU" 
                                ? "Закрепите элементы в правильном сопряжении. Избегайте хрупких укладников. Внимательно следите за углом наклона фиксации."
                                : "Assemble components together sequentially. Avoid tight physical strain. Monitor gravity angles."}
                            </p>
                          </div>
                        )}
                        {guideStep === 3 && (
                          <div className="space-y-1">
                            <h5 className="text-[11px] font-bold text-emerald-400 font-mono">
                              {lang === "RU" ? "ШАГ 3: Запуск и Валидация" : "STEP 3: Live Verification"}
                            </h5>
                            <p className="text-[10.5px] text-slate-355 leading-relaxed font-sans mt-1">
                              {lang === "RU" 
                                ? "Проверьте эргономичность получившегося бытового узла. Сделайте фото/видео подтверждение через камеру для загрузки Proof-of-Execution."
                                : "Inspect ergonomical output of this DIY setup. Snap a picture proof via camera to release Proof-of-Execution."}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Stepper actions buttons */}
                      <div className="space-y-2">
                        {guideStep < 3 ? (
                          <button
                            onClick={nextStep}
                            className="w-full py-2 bg-pink-500 hover:bg-pink-400 active:scale-95 text-white font-bold text-[10.5px] rounded-xl flex items-center justify-center gap-1 shadow-md cursor-pointer transition-all"
                          >
                            <span>{lang === "RU" ? "Шаг пройден! Далее" : "Step Done! Next"}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            onClick={executeProof}
                            disabled={payoutClaimed}
                            className={`w-full py-2 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-white font-bold text-[10.5px] rounded-xl flex items-center justify-center gap-1 shadow-md cursor-pointer transition-all ${
                              payoutClaimed ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5" : ""
                            }`}
                          >
                            <ShieldCheck className="w-4 h-4 text-emerald-300" />
                            <span>
                              {payoutClaimed 
                                ? (lang === "RU" ? "Верификация отправлена" : "Proof Transmitted") 
                                : (lang === "RU" ? "Отправить Proof-of-Execution" : "Submit Proof-of-Execution")}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* VOICE DRAFT TAB ENGINE */}
              {activeSubTab === "voice" && (
                <div className="flex-1 flex flex-col justify-between h-full space-y-3">
                  <div className="space-y-1 pb-1.5 border-b border-white/5 text-left">
                    <span className="text-[8.5px] font-mono uppercase text-pink-400 tracking-wider">
                      {lang === "RU" ? "Запись Диктовки" : "Voice Transcription Interface"}
                    </span>
                    <h4 className="text-[10px] text-slate-400 leading-snug">
                      {lang === "RU" ? "Используйте ИИ-панель для семантического распознавания идей на лету." : "Leverage neural speech encoders to list patent concepts instantly."}
                    </h4>
                  </div>

                  {/* Preset draft speech selectors */}
                  <div className="space-y-1.5 text-left">
                    <span className="text-[7.5px] font-mono uppercase text-slate-500 block">
                      {lang === "RU" ? "Выбор Диктовки:" : "Choose Draft Transcript:"}
                    </span>
                    <div className="grid grid-cols-1 gap-1.5 max-h-[100px] overflow-y-auto pr-1">
                      {voicePresets.map((pr, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedVoicePreset(idx)}
                          className={`p-2 rounded-xl text-left border text-[9px] transition-all cursor-pointer block ${
                            selectedVoicePreset === idx
                              ? "bg-pink-500/10 border-pink-500/40 text-pink-300"
                              : "bg-white/5 border-white/5 text-slate-400 hover:border-white/10"
                          }`}
                        >
                          <strong>{pr.label}</strong>
                          <p className="text-[8px] text-slate-500 mt-0.5 line-clamp-1 italic font-sans">{pr.transcript}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Realtime Transcribed Textarea */}
                  <div className="space-y-1 text-left">
                    <span className="text-[7.5px] font-mono uppercase text-slate-500 block">
                      {lang === "RU" ? "Текст идеи (редактируемый):" : "Idea text (editable):"}
                    </span>
                    <textarea
                      value={voiceTranscript}
                      onChange={(e) => setVoiceTranscript(e.target.value)}
                      className="w-full h-16 bg-black/45 border border-white/10 rounded-xl px-2.5 py-1.5 text-[9.5px] text-slate-100 outline-none focus:border-pink-500/50 resize-none font-sans"
                      placeholder={lang === "RU" ? "Надиктуйте или введите вашу идею..." : "Dictate or type your idea..."}
                    />
                  </div>

                  {/* Microphone core visualization widget */}
                  <div className="bg-black/40 rounded-2xl border border-white/5 p-2.5 flex flex-col items-center justify-center space-y-2 relative overflow-hidden">
                    {isRecording ? (
                      <div className="flex items-center space-x-1 h-5 my-0.5 select-none">
                        <div className="w-1 bg-pink-400 rounded-full animate-pulse h-4" />
                        <div className="w-1 bg-pink-500 rounded-full animate-pulse h-5 delay-75" />
                        <div className="w-1 bg-violet-400 rounded-full animate-pulse h-3 delay-150" />
                        <div className="w-1 bg-violet-500 rounded-full animate-pulse h-6 delay-300" />
                        <div className="w-1 bg-indigo-400 rounded-full animate-pulse h-4 delay-200" />
                        <div className="w-1 bg-indigo-500 rounded-full animate-pulse h-2" />
                      </div>
                    ) : (
                      <div className="flex items-center space-x-1 h-5 my-0.5 select-none">
                        <div className="w-1 h-2 bg-slate-700 rounded-full" />
                        <div className="w-1 h-2 bg-slate-700 rounded-full" />
                        <div className="w-1 h-2 bg-slate-700 rounded-full" />
                        <div className="w-1 h-2 bg-slate-700 rounded-full" />
                        <div className="w-1 h-2 bg-slate-700 rounded-full" />
                      </div>
                    )}

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={handleToggleRecording}
                        className={`p-2.5 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                          isRecording 
                            ? "bg-rose-500 text-white animate-bounce" 
                            : "bg-pink-500 hover:bg-pink-400 text-white"
                        }`}
                      >
                        {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      </button>
                      <div className="text-left">
                        <span className="text-[9.5px] font-mono block text-white">
                          {isRecording ? (lang === "RU" ? `Запись: 0:${recordTime < 10 ? '0' + recordTime : recordTime}` : `Live Rec: 0:${recordTime < 10 ? '0' + recordTime : recordTime}`) : (lang === "RU" ? "Микрофон готов" : "Mic Standby")}
                        </span>
                        <span className="text-[8px] text-slate-500 font-mono">AAC 128kbps | Web Speech API</span>
                      </div>
                    </div>
                  </div>

                  {/* Recognition button action */}
                  <button
                    onClick={handleParseSpeechDraft}
                    disabled={isParsing}
                    className="w-full py-2 bg-gradient-to-r from-pink-500 to-violet-600 active:scale-95 text-white font-bold text-[10px] rounded-xl flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-all disabled:opacity-50"
                  >
                    {isParsing ? (
                      <span>{lang === "RU" ? "СЕМАНТИЧЕСКИЙ АНАЛИЗ ИИ..." : "DECODING AUDIO DIALECTS..."}</span>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{lang === "RU" ? "Распознать ИИ и выставить" : "Publish Decoded Draft"}</span>
                      </>
                    )}
                  </button>
                </div>
              )}

            </div>

            {/* Simulated Smartphone Home indicator */}
            <div className="flex justify-center pb-1">
              <div className="w-28 h-1 bg-slate-700 rounded-full select-none" />
            </div>

          </div>
        </div>

        {/* Right Side: Execution Logs and Realtime Event Outputs */}
        <div className="lg:col-span-6 flex flex-col justify-between self-stretch bg-black/20 border border-white/5 rounded-2xl p-5 min-h-[420px] text-left">
          <div>
            <div className="flex items-center space-x-2 pb-2.5 border-b border-white/5 mb-4">
              <Award className="h-4.5 w-4.5 text-pink-400" />
              <span className="text-xs font-semibold text-white uppercase tracking-wider">
                {lang === "RU" ? "Журнал Верификации Кадров" : "Verification & Proof Ledger"}
              </span>
            </div>

            {/* List of system verifications logged */}
            <div className="space-y-2.5 max-h-[290px] overflow-y-auto pr-2">
              <div className="p-3 bg-white/5 border border-white/5 rounded-xl font-mono text-[10px] leading-relaxed text-slate-400">
                <span className="text-slate-500 font-mono text-[9px] block mb-1">
                  {lang === "RU" ? "Инструкция по зачетам:" : "Decentralized verification guidelines:"}
                </span>
                {lang === "RU" 
                  ? "Каждый лайфхак на нашей бирже проходит этап верификации. Сделав пошаговые действия на телефоне, пользователь загружает цифровое доказательство. ИИ сверяет кадры и подкрепляет статус транзакцией."
                  : "Every active patent is open to local visual validations. Executing guided steps on mobile prompts photography uploads. The neural auditor inspects the pixels, releasing token payouts on completion."}
              </div>

              {systemLogs.length === 0 ? (
                <div className="text-center p-6 text-[10px] text-slate-500 italic font-mono">
                  {lang === "RU" ? "Логи появятся при запуске пошагового симулятора или отправке медиа-отчетов." : "Status logs will spawn upon launching guide scripts or transmitting proofs."}
                </div>
              ) : (
                systemLogs.map((log, idx) => {
                  const isSuccess = log.includes("Perfect") || log.includes("пройден") || log.includes("Зачислено") || log.includes("valid") || log.includes("Dispatched");
                  return (
                    <div 
                      key={idx} 
                      className={`p-2.5 rounded-xl border font-mono text-[9.5px] leading-relaxed animate-fadeIn ${
                        isSuccess 
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300 font-semibold" 
                          : "bg-slate-900/80 border-white/5 text-slate-400"
                      }`}
                    >
                      {log}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Spark Token distribution visualization on verification */}
          <div className="p-3.5 bg-pink-500/5 border border-pink-500/15 rounded-xl space-y-2 pt-3 mt-4 text-xs font-mono">
            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-mono text-[10.5px]">
                {lang === "RU" ? "Коэффициент верификации (Vn):" : "Verification volume (Vn):"}
              </span>
              <strong className="text-pink-300 font-mono">
                {currentIndex + 3} {lang === "RU" ? "подтверждений" : "claims verified"}
              </strong>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-mono text-[10.5px]">
                {lang === "RU" ? "Ваш баланс токенов Spark:" : "Your cumulative Spark Balance:"}
              </span>
              <strong className="text-amber-400 font-mono flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-amber-400" /> {balance.toFixed(0)} SPK
              </strong>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
