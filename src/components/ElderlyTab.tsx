import { useEffect, useMemo, useState } from 'react';
import {
  Accessibility,
  Check,
  Download,
  Image as ImageIcon,
  Moon,
  Plus,
  Square,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { DRUG_MAP, DRUGS } from '../data/drugs';
import { generateCareCardPngDataUrl } from '../lib/careCardCanvas';
import { speakChinese, stopSpeaking } from '../lib/speech';
import type { ElderlyScheduleItem, TimeSlotKey } from '../types/medication';

interface ElderlyTabProps {
  elderlyMode: boolean;
  onToggleElderlyMode: () => void;
  schedule: ElderlyScheduleItem[];
  checkedIds: string[];
  onToggleChecked: (id: string) => void;
  onAddScheduleItem: (item: Omit<ElderlyScheduleItem, 'id'>) => void;
  onDeleteScheduleItem: (id: string) => void;
}

const SLOTS: Array<{
  key: TimeSlotKey;
  title: string;
  timeRange: string;
  bg: string;
  border: string;
  badgeBg: string;
  Icon: typeof Sunrise;
}> = [
  {
    key: 'morning',
    title: '早上',
    timeRange: '07:00 - 08:30',
    bg: 'bg-[#F0FAF7]',
    border: 'border-[#BDE4D8]',
    badgeBg: 'bg-[#0D7C66]',
    Icon: Sunrise,
  },
  {
    key: 'noon',
    title: '中午',
    timeRange: '11:30 - 13:00',
    bg: 'bg-[#FFFBEB]',
    border: 'border-[#FDE68A]',
    badgeBg: 'bg-[#D97706]',
    Icon: Sun,
  },
  {
    key: 'evening',
    title: '晚上',
    timeRange: '17:30 - 19:30',
    bg: 'bg-[#EFF6FF]',
    border: 'border-[#BFDBFE]',
    badgeBg: 'bg-[#1D4ED8]',
    Icon: Sunset,
  },
  {
    key: 'bedtime',
    title: '睡前',
    timeRange: '21:00 - 22:00',
    bg: 'bg-[#F5F3FF]',
    border: 'border-[#DDD6FE]',
    badgeBg: 'bg-[#6D28D9]',
    Icon: Moon,
  },
];

export function ElderlyTab({
  elderlyMode,
  onToggleElderlyMode,
  schedule,
  checkedIds,
  onToggleChecked,
  onAddScheduleItem,
  onDeleteScheduleItem,
}: ElderlyTabProps) {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [slowVoice, setSlowVoice] = useState(true);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  // Care Card Canvas PNG modal
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [recipientTitle, setRecipientTitle] = useState('给爸妈的每日安心吃药单');
  const [familyNote, setFamilyNote] = useState('爸妈按时吃药，降压药千万别配西柚！');
  const [generatedPngUrl, setGeneratedPngUrl] = useState<string | null>(null);

  // Add schedule item modal
  const [addOpen, setAddOpen] = useState(false);
  const [slot, setSlot] = useState<TimeSlotKey>('morning');
  const [selectedDrugId, setSelectedDrugId] = useState('');
  const [drugName, setDrugName] = useState('');
  const [dosageText, setDosageText] = useState('每次 1 片');
  const [mealNote, setMealNote] = useState('饭后温水整片吞服');
  const [cautionNote, setCautionNote] = useState('');

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const doneCount = useMemo(
    () => schedule.filter((item) => checkedIds.includes(item.id)).length,
    [schedule, checkedIds],
  );
  const progressPct =
    schedule.length === 0 ? 0 : Math.round((doneCount / schedule.length) * 100);

  const buildFullSpeechText = () => {
    if (schedule.length === 0) {
      return '今日暂未添加用药提醒，您可以先添加常吃药品。';
    }
    const parts: string[] = ['您好，药安心为您播报今日吃药提醒。'];
    for (const s of SLOTS) {
      const slotItems = schedule.filter((i) => i.slot === s.key);
      if (slotItems.length === 0) continue;
      const listStr = slotItems
        .map((i) => `${i.drugName.split('（')[0]}，${i.dosageText}，${i.mealNote}`)
        .join('；');
      parts.push(`${s.title}需要吃：${listStr}。`);
    }
    parts.push('温馨提醒：吃降压药期间切勿吃西柚，如感不适请及时联系家人或医生。');
    return parts.join('');
  };

  const handleSpeak = (id: string, text: string) => {
    setSpeechNotice(null);
    if (speakingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }

    const ok = speakChinese(text, {
      rate: slowVoice ? 0.84 : 1.0,
      onStart: () => setSpeakingId(id),
      onEnd: () => setSpeakingId(null),
      onError: (msg) => {
        setSpeakingId(null);
        setSpeechNotice(msg);
      },
    });
    if (ok) {
      setSpeakingId(id);
    }
  };

  const handleOpenCareCard = () => {
    setCardModalOpen(true);
    try {
      const png = generateCareCardPngDataUrl({
        recipientTitle,
        items: schedule,
        familyNote,
      });
      setGeneratedPngUrl(png);
    } catch {
      setGeneratedPngUrl(null);
    }
  };

  const handleRegenerateCard = () => {
    try {
      const png = generateCareCardPngDataUrl({
        recipientTitle,
        items: schedule,
        familyNote,
      });
      setGeneratedPngUrl(png);
    } catch {
      setGeneratedPngUrl(null);
    }
  };

  const handleDownloadPng = () => {
    if (!generatedPngUrl) return;
    const link = document.createElement('a');
    link.href = generatedPngUrl;
    link.download = `药安心-${recipientTitle || '给爸妈的用药提醒卡'}.png`;
    link.click();
  };

  const handlePresetDrugChange = (id: string) => {
    setSelectedDrugId(id);
    const d = DRUG_MAP[id];
    if (d) {
      setDrugName(d.brandName);
      setMealNote(d.timingGuidance.slice(0, 26));
      setCautionNote(d.elderlyTip);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!drugName.trim()) return;
    onAddScheduleItem({
      slot,
      drugId: selectedDrugId || undefined,
      drugName: drugName.trim(),
      dosageText: dosageText.trim() || '每次1片',
      mealNote: mealNote.trim() || '温水送服',
      cautionNote: cautionNote.trim() || undefined,
    });
    setAddOpen(false);
    setSelectedDrugId('');
    setDrugName('');
    setDosageText('每次 1 片');
    setMealNote('饭后温水送服');
    setCautionNote('');
  };

  return (
    <div className="space-y-4 px-3.5 pb-6 pt-3">
      {/* 1. Large-Font High-Contrast Mode Control Banner */}
      <section className="rounded-2xl border border-[#CDE9E1] bg-gradient-to-br from-[#ECF7F4] to-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2
              className={`font-extrabold text-[#123A30] ${
                elderlyMode ? 'text-[22px]' : 'text-[16px]'
              }`}
            >
              适老关怀 · 爸妈吃药不犯愁
            </h2>
            <p
              className={`mt-0.5 text-[#3F5C53] ${
                elderlyMode ? 'text-[15px]' : 'text-xs'
              }`}
            >
              大字高对比度打卡 · 语音朗读 · 一键发长图
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleElderlyMode}
            aria-pressed={elderlyMode}
            className={`inline-flex items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 font-bold transition active:scale-95 shrink-0 cursor-pointer ${
              elderlyMode
                ? 'border-[#0D7C66] bg-[#0D7C66] text-white text-sm'
                : 'border-[#0D7C66] bg-white text-[#0D7C66] text-xs'
            }`}
          >
            <Accessibility className="h-4.5 w-4.5" />
            <span>{elderlyMode ? '已开启大字版' : '开启超高对比大字'}</span>
          </button>
        </div>

        {/* Today's Adherence Bar */}
        <div className="rounded-xl bg-white/90 border border-[#D7EAE3] p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span
              className={`font-bold text-[#1A2420] ${
                elderlyMode ? 'text-[16px]' : 'text-xs'
              }`}
            >
              今日按时吃药进度
            </span>
            <span
              className={`font-extrabold text-[#0D7C66] tabular-nums ${
                elderlyMode ? 'text-[18px]' : 'text-sm'
              }`}
            >
              {doneCount} / {schedule.length} 项（{progressPct}%）
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-[#E5EFEA]">
            <div
              className="h-full rounded-full bg-[#0D7C66] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Voice Read-Aloud & Canvas Care Card Hero CTAs */}
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => handleSpeak('full', buildFullSpeechText())}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl font-extrabold text-white shadow-sm transition active:scale-[0.99] cursor-pointer ${
              speakingId === 'full'
                ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                : 'bg-[#0D7C66] hover:bg-[#095E4D]'
            } ${elderlyMode ? 'py-4 text-[19px]' : 'py-3 text-sm'}`}
          >
            {speakingId === 'full' ? (
              <>
                <Square className="h-5 w-5 fill-current" />
                <span>停止语音播报</span>
              </>
            ) : (
              <>
                <Volume2 className="h-5 w-5" />
                <span>语音播报今日吃药提醒</span>
              </>
            )}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleOpenCareCard}
              className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#0D7C66]/45 bg-white font-bold text-[#0D7C66] hover:bg-[#F2FBF8] transition cursor-pointer ${
                elderlyMode ? 'py-3 text-[15px]' : 'py-2.5 text-xs'
              }`}
            >
              <ImageIcon className="h-4 w-4 shrink-0" />
              <span>生成发给爸妈长图</span>
            </button>

            <button
              type="button"
              onClick={() => setSlowVoice((v) => !v)}
              className={`flex items-center justify-center gap-1.5 rounded-xl border border-[#DCE5E1] bg-white font-semibold text-[#3C4B46] hover:border-[#0D7C66]/40 transition cursor-pointer ${
                elderlyMode ? 'py-3 text-[15px]' : 'py-2.5 text-xs'
              }`}
            >
              <span>语速：{slowVoice ? '慢速清晰' : '标准语速'}</span>
            </button>
          </div>
        </div>

        {speechNotice && (
          <p className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 text-xs text-[#92400E]">
            {speechNotice}
          </p>
        )}
      </section>

      {/* 2. Color-coded 早 / 中 / 晚 / 睡前 Timeline */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3
            className={`font-extrabold text-[#1A2420] ${
              elderlyMode ? 'text-[19px]' : 'text-[15px]'
            }`}
          >
            今日吃药时间表（点圆圈打卡）
          </h3>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1 rounded-full bg-[#1A2420] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>加一项提醒</span>
          </button>
        </div>

        {SLOTS.map(({ key, title, timeRange, bg, border, badgeBg, Icon }) => {
          const slotItems = schedule.filter((i) => i.slot === key);
          if (slotItems.length === 0) return null;

          const slotSpeechText = `${title}吃药提醒：` +
            slotItems
              .map((i) => `${i.drugName.split('（')[0]}，${i.dosageText}，${i.mealNote}`)
              .join('；');

          return (
            <div
              key={key}
              className={`overflow-hidden rounded-2xl border-2 bg-white shadow-2xs ${border}`}
            >
              {/* Slot Banner */}
              <div
                className={`flex items-center justify-between px-3.5 py-2.5 ${bg}`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-extrabold text-white ${badgeBg} ${
                      elderlyMode ? 'text-[16px]' : 'text-xs'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {title}
                  </span>
                  <span
                    className={`font-semibold text-[#3C4B46] tabular-nums ${
                      elderlyMode ? 'text-[15px]' : 'text-xs'
                    }`}
                  >
                    {timeRange}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleSpeak(`slot-${key}`, slotSpeechText)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                    speakingId === `slot-${key}`
                      ? 'border-[#DC2626] bg-[#DC2626] text-white'
                      : 'border-black/10 bg-white text-[#23322D]'
                  }`}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>{speakingId === `slot-${key}` ? '播报中' : '读这段'}</span>
                </button>
              </div>

              {/* Slot Medications */}
              <div className="divide-y divide-[#F0EDE5]">
                {slotItems.map((item) => {
                  const checked = checkedIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className={`p-3.5 transition ${
                        checked ? 'bg-[#F7FCF9]' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleChecked(item.id)}
                          aria-pressed={checked}
                          aria-label={
                            checked
                              ? `取消打卡 ${item.drugName}`
                              : `打卡已吃 ${item.drugName}`
                          }
                          className={`mt-0.5 flex shrink-0 items-center justify-center rounded-2xl border-2 transition active:scale-95 cursor-pointer ${
                            elderlyMode ? 'h-13 w-13' : 'h-10 w-10'
                          } ${
                            checked
                              ? 'border-[#0D7C66] bg-[#0D7C66] text-white shadow-xs'
                              : 'border-[#B9C5C0] bg-[#FAFAF7] text-transparent hover:border-[#0D7C66]'
                          }`}
                        >
                          <Check
                            className={elderlyMode ? 'h-7 w-7' : 'h-5 w-5'}
                            strokeWidth={3}
                          />
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p
                              className={`font-extrabold leading-snug ${
                                checked
                                  ? 'text-[#0D7C66] line-through decoration-2'
                                  : 'text-[#15201C]'
                              } ${elderlyMode ? 'text-[21px]' : 'text-[15px]'}`}
                            >
                              {item.drugName}
                            </p>
                            <button
                              type="button"
                              onClick={() => onDeleteScheduleItem(item.id)}
                              aria-label={`移除 ${item.drugName}`}
                              className="p-1 text-[#9AA6A1] hover:text-[#DC2626] shrink-0 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-lg bg-[#ECF7F4] px-2.5 py-0.5 font-extrabold text-[#0D7C66] ${
                                elderlyMode ? 'text-[17px]' : 'text-xs'
                              }`}
                            >
                              {item.dosageText}
                            </span>
                            <span
                              className={`font-semibold text-[#42514C] ${
                                elderlyMode ? 'text-[16px]' : 'text-xs'
                              }`}
                            >
                              {item.mealNote}
                            </span>
                          </div>

                          {item.cautionNote && (
                            <p
                              className={`mt-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-1.5 font-semibold text-[#991B1B] leading-relaxed ${
                                elderlyMode ? 'text-[15px]' : 'text-[11px]'
                              }`}
                            >
                              ⚠️ {item.cautionNote}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* Canvas Care Card PNG Generator Modal */}
      {cardModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="发给爸妈的用药提醒长图"
        >
          <div className="w-full max-w-[430px] rounded-t-3xl sm:rounded-3xl bg-[#FAFAF7] shadow-2xl border border-[#E6E3DA] max-h-[90dvh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E6E3DA] bg-white px-4 py-3">
              <div>
                <h2 className="text-[15px] font-bold text-[#1A2420]">
                  发给爸妈的高清用药长图
                </h2>
                <p className="text-[11px] text-[#5F6D68]">
                  HTML5 Canvas 本地实时绘制 · 可发微信/支付宝家人群或打印贴墙
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCardModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F2F0E9] text-[#4C5954] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto app-scroll p-4 space-y-3">
              {/* Quick customizer */}
              <div className="space-y-2 rounded-2xl border border-[#E6E3DA] bg-white p-3">
                <div className="grid grid-cols-1 gap-2">
                  <input
                    type="text"
                    value={recipientTitle}
                    onChange={(e) => setRecipientTitle(e.target.value)}
                    placeholder="卡片标题，如：给爸爸的每日安心吃药单"
                    className="rounded-xl border border-[#DDDAD1] bg-[#FAFAF7] px-3 py-1.5 text-xs text-[#1A2420]"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={familyNote}
                      onChange={(e) => setFamilyNote(e.target.value)}
                      placeholder="写一句给爸妈的叮嘱..."
                      className="flex-1 rounded-xl border border-[#DDDAD1] bg-[#FAFAF7] px-3 py-1.5 text-xs text-[#1A2420]"
                    />
                    <button
                      type="button"
                      onClick={handleRegenerateCard}
                      className="shrink-0 rounded-xl bg-[#ECF7F4] px-3 py-1.5 text-xs font-bold text-[#0D7C66] border border-[#CDE9E1] cursor-pointer"
                    >
                      刷新长图
                    </button>
                  </div>
                </div>
              </div>

              {generatedPngUrl ? (
                <div className="overflow-hidden rounded-2xl border border-[#DEDBD2] bg-white shadow-sm">
                  <img
                    src={generatedPngUrl}
                    alt="发给爸妈的用药提醒长图预览"
                    className="w-full h-auto block"
                  />
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#D5D2C8] py-8 text-center text-xs text-[#6B7873]">
                  长图生成失败，请点击「刷新长图」重试。
                </div>
              )}
            </div>

            <div className="sticky bottom-0 shrink-0 border-t border-[#E6E3DA] bg-white/95 px-4 py-3 backdrop-blur-md safe-pb">
              <button
                type="button"
                disabled={!generatedPngUrl}
                onClick={handleDownloadPng}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D7C66] py-3 text-sm font-extrabold text-white shadow-xs hover:bg-[#095E4D] active:scale-[0.99] transition disabled:opacity-40 cursor-pointer"
              >
                <Download className="h-4.5 w-4.5" />
                <span>保存高清长图 (PNG) 发给爸妈</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Schedule Item Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="新增用药提醒"
        >
          <form
            onSubmit={handleAddSubmit}
            className="w-full max-w-[430px] rounded-t-3xl sm:rounded-3xl bg-[#FAFAF7] shadow-2xl border border-[#E6E3DA] max-h-[85dvh] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#E6E3DA] bg-white px-4 py-3">
              <h2 className="text-[15px] font-bold text-[#1A2420]">
                添加爸妈每日吃药提醒
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F2F0E9] text-[#4C5954] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto app-scroll p-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                  服药时段
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {SLOTS.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setSlot(s.key)}
                      className={`rounded-xl py-2 text-xs font-bold border transition cursor-pointer ${
                        slot === s.key
                          ? 'border-[#0D7C66] bg-[#0D7C66] text-white'
                          : 'border-[#DCD9D0] bg-white text-[#4A5853]'
                      }`}
                    >
                      {s.title}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                  从家庭常备药库快选（自动填充忌口）
                </label>
                <select
                  value={selectedDrugId}
                  onChange={(e) => handlePresetDrugChange(e.target.value)}
                  className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs"
                >
                  <option value="">-- 手动填写药品 --</option>
                  {DRUGS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.brandName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                  药品名称 *
                </label>
                <input
                  type="text"
                  required
                  value={drugName}
                  onChange={(e) => setDrugName(e.target.value)}
                  placeholder="例如：络活喜（氨氯地平）"
                  className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                    每次剂量
                  </label>
                  <input
                    type="text"
                    value={dosageText}
                    onChange={(e) => setDosageText(e.target.value)}
                    placeholder="每次 1 片"
                    className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                    饭前/饭后服法
                  </label>
                  <input
                    type="text"
                    value={mealNote}
                    onChange={(e) => setMealNote(e.target.value)}
                    placeholder="早饭后整片吞服"
                    className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                  红字安全提醒（可选）
                </label>
                <input
                  type="text"
                  value={cautionNote}
                  onChange={(e) => setCautionNote(e.target.value)}
                  placeholder="例如：吃这个药千万别吃西柚"
                  className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0D7C66] py-2.5 text-sm font-bold text-white cursor-pointer"
              >
                加入每日吃药时间表
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
