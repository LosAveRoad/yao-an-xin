import { useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { CabinetTab } from './components/CabinetTab';
import { DesktopCompanion } from './components/DesktopCompanion';
import { ElderlyTab } from './components/ElderlyTab';
import { MobileHeader } from './components/MobileHeader';
import { QaTab } from './components/QaTab';
import { RadarTab } from './components/RadarTab';
import { PRESET_SCENARIOS } from './data/drugs';
import {
  addDaysYmd,
  buildDefaultCabinet,
  classifyExpiry,
} from './lib/cabinetUtils';
import { analyzeMedicationSafety } from './lib/interactionEngine';
import type {
  AppTab,
  CabinetItem,
  CustomLlmConfig,
  ElderlyScheduleItem,
  LifestyleFactorId,
} from './types/medication';

const STORAGE_KEYS = {
  cabinet: 'yao_an_xin_cabinet_v1',
  schedule: 'yao_an_xin_schedule_v1',
  elderlyMode: 'yao_an_xin_elderly_mode_v1',
  llmConfig: 'yao_an_xin_llm_config_v1',
};

const DEFAULT_ELDERLY_SCHEDULE: ElderlyScheduleItem[] = [
  {
    id: 'sch-1',
    slot: 'morning',
    drugId: 'amlodipine',
    drugName: '络活喜（苯磺酸氨氯地平片）',
    dosageText: '每次 1 片',
    mealNote: '早饭后固定时间温水吞服',
    cautionNote: '吃这个降压药期间千万别吃西柚、西柚汁或杨枝甘露！',
  },
  {
    id: 'sch-2',
    slot: 'morning',
    drugId: 'aspirin',
    drugName: '拜阿司匹灵（阿司匹林肠溶片）',
    dosageText: '每次 1 片',
    mealNote: '早饭前半小时整片吞服（勿掰开）',
    cautionNote: '如发烧牙疼切勿自行加吃布洛芬；留心大便是否发黑。',
  },
  {
    id: 'sch-3',
    slot: 'noon',
    drugId: 'metformin',
    drugName: '格华止（盐酸二甲双胍片）',
    dosageText: '每次 1 片',
    mealNote: '午饭随餐或饭后立即服用',
    cautionNote: '吃降糖药期间绝对不能喝酒或喝含酒精的藿香正气水。',
  },
  {
    id: 'sch-4',
    slot: 'evening',
    drugId: 'metformin',
    drugName: '格华止（盐酸二甲双胍片）',
    dosageText: '每次 1 片',
    mealNote: '晚饭随餐服用更护胃',
  },
  {
    id: 'sch-5',
    slot: 'bedtime',
    drugId: 'atorvastatin',
    drugName: '立普妥（阿托伐他汀钙片）',
    dosageText: '每次 1 片',
    mealNote: '睡前温水吞服',
    cautionNote: '如感小腿莫名酸痛无力，请及时告诉子女并就医复查。',
  },
];

function safeReadStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('radar');
  const [selectedDrugIds, setSelectedDrugIds] = useState<string[]>(
    () => PRESET_SCENARIOS[0].drugIds,
  );
  const [selectedFactors, setSelectedFactors] = useState<LifestyleFactorId[]>([]);

  const [elderlyMode, setElderlyMode] = useState<boolean>(() =>
    safeReadStorage(STORAGE_KEYS.elderlyMode, false),
  );

  const [cabinetItems, setCabinetItems] = useState<CabinetItem[]>(() =>
    safeReadStorage(STORAGE_KEYS.cabinet, buildDefaultCabinet()),
  );

  const [schedule, setSchedule] = useState<ElderlyScheduleItem[]>(() =>
    safeReadStorage(STORAGE_KEYS.schedule, DEFAULT_ELDERLY_SCHEDULE),
  );

  const todayCheckedKey = `yao_an_xin_checked_${addDaysYmd(new Date(), 0)}`;
  const [checkedIds, setCheckedIds] = useState<string[]>(() =>
    safeReadStorage(todayCheckedKey, ['sch-1']),
  );

  const [llmConfig, setLlmConfig] = useState<CustomLlmConfig>(() =>
    safeReadStorage(STORAGE_KEYS.llmConfig, {
      enabled: false,
      baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      apiKey: '',
      model: 'qwen-plus',
    }),
  );

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Sync persistent state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.cabinet, JSON.stringify(cabinetItems));
    } catch {
      // ignore quota errors
    }
  }, [cabinetItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.schedule, JSON.stringify(schedule));
    } catch {
      // ignore
    }
  }, [schedule]);

  useEffect(() => {
    try {
      window.localStorage.setItem(todayCheckedKey, JSON.stringify(checkedIds));
    } catch {
      // ignore
    }
  }, [todayCheckedKey, checkedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.elderlyMode,
        JSON.stringify(elderlyMode),
      );
    } catch {
      // ignore
    }
  }, [elderlyMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.llmConfig, JSON.stringify(llmConfig));
    } catch {
      // ignore
    }
  }, [llmConfig]);

  // Reset inner scroll on tab change
  const handleChangeTab = (tab: AppTab) => {
    setActiveTab(tab);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Real-time deterministic clinical analysis
  const analysis = useMemo(
    () => analyzeMedicationSafety(selectedDrugIds, selectedFactors),
    [selectedDrugIds, selectedFactors],
  );

  const expiredCabinetCount = useMemo(() => {
    const today = new Date();
    return cabinetItems.filter(
      (item) => classifyExpiry(item.expiryDate, today).status === 'expired',
    ).length;
  }, [cabinetItems]);

  const handleToggleDrug = (drugId: string) => {
    setSelectedDrugIds((prev) =>
      prev.includes(drugId)
        ? prev.filter((id) => id !== drugId)
        : [...prev, drugId],
    );
  };

  const handleToggleFactor = (factorId: LifestyleFactorId) => {
    setSelectedFactors((prev) =>
      prev.includes(factorId)
        ? prev.filter((id) => id !== factorId)
        : [...prev, factorId],
    );
  };

  const handleApplyPreset = (
    drugIds: string[],
    factors: LifestyleFactorId[] = [],
  ) => {
    setSelectedDrugIds(drugIds);
    setSelectedFactors(factors);
  };

  const handleSendToRadar = (drugIds: string[]) => {
    setSelectedDrugIds(drugIds);
    setSelectedFactors([]);
    handleChangeTab('radar');
  };

  const handleJumpDemo = (
    tab: AppTab,
    presetDrugIds?: string[],
    factors?: LifestyleFactorId[],
    enableElderly?: boolean,
  ) => {
    if (presetDrugIds) {
      setSelectedDrugIds(presetDrugIds);
      setSelectedFactors(factors ?? []);
    }
    if (typeof enableElderly === 'boolean') {
      setElderlyMode(enableElderly);
    }
    handleChangeTab(tab);
  };

  const handleAddCabinetItem = (item: Omit<CabinetItem, 'id'>) => {
    setCabinetItems((prev) => [
      { ...item, id: `cab-${Date.now()}` },
      ...prev,
    ]);
  };

  const handleUpdateCabinetItem = (updated: CabinetItem) => {
    setCabinetItems((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
  };

  const handleDeleteCabinetItem = (id: string) => {
    setCabinetItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleResetCabinet = () => {
    setCabinetItems(buildDefaultCabinet());
  };

  const handleToggleScheduleChecked = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleAddScheduleItem = (item: Omit<ElderlyScheduleItem, 'id'>) => {
    setSchedule((prev) => [...prev, { ...item, id: `sch-${Date.now()}` }]);
  };

  const handleDeleteScheduleItem = (id: string) => {
    setSchedule((prev) => prev.filter((item) => item.id !== id));
    setCheckedIds((prev) => prev.filter((x) => x !== id));
  };

  return (
    <div className="min-h-dvh w-full bg-[#F2F0E9] sm:py-6 sm:px-6 lg:flex lg:items-center lg:justify-center lg:gap-10 xl:gap-14">
      {/* Desktop Editorial Companion Rail (hidden on mobile for 100% native Alipay WebView feel) */}
      <DesktopCompanion activeTab={activeTab} onJumpDemo={handleJumpDemo} />

      {/* Mobile-First Alipay Mini-App / WebView Shell */}
      <main className="mx-auto flex h-dvh sm:h-[844px] sm:max-h-[calc(100dvh-3rem)] w-full sm:w-[412px] flex-col overflow-hidden bg-[#F6F5F0] sm:rounded-[34px] sm:border sm:border-[#DEDAD0] sm:shadow-[0_24px_60px_-20px_rgba(13,60,48,0.22)]">
        <MobileHeader
          elderlyMode={elderlyMode}
          onToggleElderlyMode={() => setElderlyMode((v) => !v)}
        />

        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto app-scroll"
        >
          {activeTab === 'radar' && (
            <RadarTab
              selectedDrugIds={selectedDrugIds}
              selectedFactors={selectedFactors}
              analysis={analysis}
              elderlyMode={elderlyMode}
              onSetDrugs={setSelectedDrugIds}
              onToggleDrug={handleToggleDrug}
              onToggleFactor={handleToggleFactor}
              onApplyPreset={handleApplyPreset}
            />
          )}

          {activeTab === 'cabinet' && (
            <CabinetTab
              items={cabinetItems}
              elderlyMode={elderlyMode}
              onAddItem={handleAddCabinetItem}
              onUpdateItem={handleUpdateCabinetItem}
              onDeleteItem={handleDeleteCabinetItem}
              onResetDefault={handleResetCabinet}
              onSendToRadar={handleSendToRadar}
            />
          )}

          {activeTab === 'elderly' && (
            <ElderlyTab
              elderlyMode={elderlyMode}
              onToggleElderlyMode={() => setElderlyMode((v) => !v)}
              schedule={schedule}
              checkedIds={checkedIds}
              onToggleChecked={handleToggleScheduleChecked}
              onAddScheduleItem={handleAddScheduleItem}
              onDeleteScheduleItem={handleDeleteScheduleItem}
            />
          )}

          {activeTab === 'qa' && (
            <QaTab
              elderlyMode={elderlyMode}
              llmConfig={llmConfig}
              onSaveLlmConfig={setLlmConfig}
              onInspectInRadar={handleSendToRadar}
            />
          )}
        </div>

        <BottomNav
          activeTab={activeTab}
          onChangeTab={handleChangeTab}
          radarRiskLevel={analysis.overallLevel}
          expiredCabinetCount={expiredCabinetCount}
          elderlyMode={elderlyMode}
        />
      </main>
    </div>
  );
}

export default App;
