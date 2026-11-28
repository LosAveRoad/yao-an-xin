import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Flame,
  Info,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  DRUG_CATEGORY_META,
  DRUG_MAP,
  DRUGS,
  LIFESTYLE_FACTORS,
  PRESET_SCENARIOS,
} from '../data/drugs';
import type {
  DrugCategory,
  LifestyleFactorId,
  SafetyAnalysisResult,
} from '../types/medication';
import { BoxScannerModal } from './BoxScannerModal';
import { RiskBadge } from './RiskBadge';

interface RadarTabProps {
  selectedDrugIds: string[];
  selectedFactors: LifestyleFactorId[];
  analysis: SafetyAnalysisResult;
  elderlyMode: boolean;
  onSetDrugs: (drugIds: string[]) => void;
  onToggleDrug: (drugId: string) => void;
  onToggleFactor: (factorId: LifestyleFactorId) => void;
  onApplyPreset: (drugIds: string[], factors?: LifestyleFactorId[]) => void;
}

export function RadarTab({
  selectedDrugIds,
  selectedFactors,
  analysis,
  elderlyMode,
  onSetDrugs,
  onToggleDrug,
  onToggleFactor,
  onApplyPreset,
}: RadarTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | DrugCategory>('all');
  const [expandedFindingIds, setExpandedFindingIds] = useState<Record<string, boolean>>({});
  const [inspectedDrugId, setInspectedDrugId] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const isFindingExpanded = (id: string, index: number) => {
    if (id in expandedFindingIds) return expandedFindingIds[id];
    // Expand top 2 findings by default for immediate 10-second clarity
    return index < 2;
  };

  const toggleFinding = (id: string, current: boolean) => {
    setExpandedFindingIds((prev) => ({ ...prev, [id]: !current }));
  };

  const filteredDrugs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DRUGS.filter((drug) => {
      if (activeCategory !== 'all' && drug.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        drug.brandName.toLowerCase().includes(q) ||
        drug.genericName.toLowerCase().includes(q) ||
        drug.aliases.some((a) => a.toLowerCase().includes(q)) ||
        drug.activeIngredients.some((ing) => ing.name.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, activeCategory]);

  const verdictStyles =
    analysis.overallLevel === 'red'
      ? {
          wrap: 'border-[#FCA5A5] bg-gradient-to-br from-[#FEF2F2] to-[#FFF5F5]',
          iconBg: 'bg-[#DC2626] text-white',
          title: 'text-[#991B1B]',
          sub: 'text-[#7F1D1D]/90',
          Icon: ShieldAlert,
        }
      : analysis.overallLevel === 'amber'
        ? {
            wrap: 'border-[#FCD34D] bg-gradient-to-br from-[#FFFBEB] to-[#FEF9E7]',
            iconBg: 'bg-[#D97706] text-white',
            title: 'text-[#92400E]',
            sub: 'text-[#78350F]/90',
            Icon: AlertTriangle,
          }
        : {
            wrap: 'border-[#86EFAC] bg-gradient-to-br from-[#ECFDF5] to-[#F3FBF8]',
            iconBg: 'bg-[#0D7C66] text-white',
            title: 'text-[#065F46]',
            sub: 'text-[#064E3B]/85',
            Icon: CheckCircle2,
          };

  const VerdictIcon = verdictStyles.Icon;

  const handleScannerConfirm = (ids: string[]) => {
    const merged = Array.from(new Set([...selectedDrugIds, ...ids]));
    onSetDrugs(merged);
  };

  const inspectedDrug = inspectedDrugId ? DRUG_MAP[inspectedDrugId] : null;

  return (
    <div className="space-y-4 px-3.5 pb-6 pt-3">
      {/* 1. One-tap realistic household presets */}
      <section aria-label="常见家庭药单模板">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Flame className="h-4 w-4 shrink-0 text-[#0D7C66]" />
            <h2
              className={`font-bold text-[#1A2420] truncate ${
                elderlyMode ? 'text-base' : 'text-[13px]'
              }`}
            >
              一键体验家庭真实用药场景
            </h2>
          </div>
          <span className="shrink-0 rounded-full bg-[#ECE9E0]/85 px-2 py-0.5 text-[10px] font-semibold text-[#55635E]">
            左右滑动切换 {PRESET_SCENARIOS.length} 组场景 →
          </span>
        </div>

        <div className="relative -mr-3.5">
          <div className="flex gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 pr-10">
            {PRESET_SCENARIOS.map((preset) => {
              const isCurrent =
                preset.drugIds.length === selectedDrugIds.length &&
                preset.drugIds.every((id) => selectedDrugIds.includes(id));

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset.drugIds, preset.factors)}
                  className={`min-w-[205px] max-w-[225px] shrink-0 snap-start rounded-2xl border p-3 text-left transition active:scale-[0.98] cursor-pointer ${
                    isCurrent
                      ? 'border-[#0D7C66] bg-[#ECF7F4] ring-1 ring-[#0D7C66]/30'
                      : 'border-[#E6E3DA] bg-white hover:border-[#0D7C66]/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        preset.expectedTone === 'red'
                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                          : 'bg-[#DCFCE7] text-[#047857]'
                      }`}
                    >
                      {preset.badge}
                    </span>
                    {isCurrent && (
                      <span className="text-[10px] font-bold text-[#0D7C66]">
                        当前方案
                      </span>
                    )}
                  </div>
                  <p
                    className={`mt-1.5 font-bold text-[#1A2420] leading-snug ${
                      elderlyMode ? 'text-[15px]' : 'text-[13px]'
                    }`}
                  >
                    {preset.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#5F6D68]">
                    {preset.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#F6F5F0] via-[#F6F5F0]/80 to-transparent"
          />
        </div>
      </section>

      {/* 2. Live Safety Verdict Banner */}
      <section
        aria-live="polite"
        className={`rounded-2xl border p-4 shadow-xs transition-colors ${verdictStyles.wrap}`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-xs ${verdictStyles.iconBg}`}
          >
            <VerdictIcon className="h-5.5 w-5.5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              className={`font-extrabold leading-snug ${verdictStyles.title} ${
                elderlyMode ? 'text-[19px]' : 'text-[15px]'
              }`}
            >
              {analysis.summaryTitle}
            </h2>
            <p
              className={`mt-1 leading-relaxed ${verdictStyles.sub} ${
                elderlyMode ? 'text-[15px]' : 'text-xs'
              }`}
            >
              {analysis.summarySubtitle}
            </p>
          </div>
        </div>

        {/* Active ingredient overlap pills */}
        {analysis.overlaps.length > 0 && (
          <div className="mt-3 rounded-xl border border-black/8 bg-white/85 p-2.5 space-y-1.5">
            <p className="text-[11px] font-bold text-[#7F1D1D]">
              检出隐形重复有效成分：
            </p>
            <div className="flex flex-wrap gap-1.5">
              {analysis.overlaps.map((ov) => (
                <span
                  key={ov.canonicalKey}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold ${
                    ov.severity === 'red'
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-[#F59E0B] text-white'
                  }`}
                >
                  <span>{ov.ingredientName}</span>
                  {ov.totalDoseMgPerUnit && (
                    <span className="rounded bg-black/15 px-1 text-[10px] tabular-nums">
                      单次叠加 {ov.totalDoseMgPerUnit}mg
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. Expandable Clinical Findings */}
      {analysis.findings.length > 0 && (
        <section aria-label="冲突排查详情" className="space-y-2.5">
          {analysis.findings.map((finding, idx) => {
            const expanded = isFindingExpanded(finding.id, idx);
            const isRed = finding.severity === 'red';
            return (
              <article
                key={finding.id}
                className={`overflow-hidden rounded-2xl border bg-white shadow-2xs transition ${
                  isRed ? 'border-[#FECACA]' : 'border-[#FDE68A]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleFinding(finding.id, expanded)}
                  aria-expanded={expanded}
                  className={`flex w-full items-start justify-between gap-2.5 p-3.5 text-left cursor-pointer ${
                    isRed ? 'bg-[#FEF2F2]/60' : 'bg-[#FFFBEB]/65'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <RiskBadge
                        level={finding.severity}
                        label={isRed ? '高危禁联' : '注意事项'}
                      />
                      {finding.category === 'duplicate_ingredient' && (
                        <span className="rounded-full bg-[#7F1D1D] px-2 py-0.5 text-[10px] font-bold text-white">
                          重复成分
                        </span>
                      )}
                      {finding.category === 'timing_spacing' && (
                        <span className="rounded-full bg-[#B45309] px-2 py-0.5 text-[10px] font-bold text-white">
                          错峰间隔
                        </span>
                      )}
                    </div>
                    <h3
                      className={`font-bold leading-snug text-[#1A2420] ${
                        elderlyMode ? 'text-[17px]' : 'text-[14px]'
                      }`}
                    >
                      {finding.title}
                    </h3>
                    <div className="flex flex-wrap gap-1">
                      {finding.involvedLabels.map((lbl) => (
                        <span
                          key={lbl}
                          className="rounded-md bg-white/90 border border-black/10 px-1.5 py-0.5 text-[11px] font-medium text-[#374640]"
                        >
                          {lbl.split('（')[0]}
                        </span>
                      ))}
                    </div>
                  </div>
                  <span className="mt-1 rounded-full bg-white p-1 text-[#5E6C67] border border-black/8 shrink-0">
                    {expanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </span>
                </button>

                {expanded && (
                  <div className="space-y-3 border-t border-[#F0EDE5] p-3.5">
                    <div className="rounded-xl bg-[#FAFAF7] p-3 border border-[#ECE9E0]">
                      <p className="text-xs font-bold text-[#991B1B] mb-1">
                        为什么危险？
                      </p>
                      <p
                        className={`leading-relaxed text-[#2A3631] ${
                          elderlyMode ? 'text-[16px]' : 'text-[13px]'
                        }`}
                      >
                        {finding.whyDangerous}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#ECF7F4] p-3 border border-[#CDE9E1]">
                      <p className="text-xs font-bold text-[#0D7C66] mb-1">
                        现在该怎么办？
                      </p>
                      <p
                        className={`leading-relaxed text-[#143D33] font-medium ${
                          elderlyMode ? 'text-[16px]' : 'text-[13px]'
                        }`}
                      >
                        {finding.whatToDo}
                      </p>
                    </div>

                    <p className="text-[11px] text-[#7A8782] flex items-center gap-1">
                      <Info className="h-3.5 w-3.5 shrink-0" />
                      <span>参考依据：{finding.clinicalReference}</span>
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* 4. Active Medications & Diet/Lifestyle Factors Card */}
      <section className="rounded-2xl border border-[#E6E3DA] bg-white p-3.5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2
              className={`font-bold text-[#1A2420] ${
                elderlyMode ? 'text-[17px]' : 'text-[14px]'
              }`}
            >
              当前排查药单（{selectedDrugIds.length}）
            </h2>
            {selectedDrugIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onSetDrugs([]);
                  setInspectedDrugId(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium text-[#707D78] hover:bg-[#F3F1EA] hover:text-[#DC2626] transition cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
                清空
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0D7C66] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#095E4D] active:scale-95 transition cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>拍药盒识别</span>
          </button>
        </div>

        {selectedDrugIds.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D6D3C9] bg-[#FAFAF7] py-5 text-center">
            <p className="text-xs text-[#66746F]">
              暂未选择药品，点上方场景或下方药品库快速添加
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {selectedDrugIds.map((id) => {
              const drug = DRUG_MAP[id];
              if (!drug) return null;
              const isInspected = inspectedDrugId === id;
              return (
                <div
                  key={id}
                  className={`inline-flex items-center rounded-xl border transition ${
                    isInspected
                      ? 'border-[#0D7C66] bg-[#ECF7F4] text-[#0D7C66]'
                      : 'border-[#DCEAE5] bg-[#F5FBF9] text-[#1A352D]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setInspectedDrugId(isInspected ? null : id)
                    }
                    className={`px-2.5 py-1.5 font-semibold cursor-pointer ${
                      elderlyMode ? 'text-[14px]' : 'text-xs'
                    }`}
                    title="点击查看有效成分"
                  >
                    {drug.brandName.split('（')[0]}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleDrug(id);
                      if (inspectedDrugId === id) setInspectedDrugId(null);
                    }}
                    aria-label={`移除 ${drug.brandName}`}
                    className="pr-2 pl-0.5 py-1.5 text-[#668077] hover:text-[#DC2626] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Inline drug active-ingredient inspector when user taps a pill */}
        {inspectedDrug && (
          <div className="rounded-xl border border-[#CDE9E1] bg-[#F5FBF9] p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0D7C66]">
                {inspectedDrug.brandName} · 有效成分拆解
              </span>
              <button
                type="button"
                onClick={() => setInspectedDrugId(null)}
                className="text-[#5F736C] hover:text-[#1A2420] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {inspectedDrug.activeIngredients.map((ing) => (
                <span
                  key={ing.canonicalKey}
                  className="rounded-md bg-white border border-[#D4E9E2] px-2 py-0.5 text-[11px] font-semibold text-[#1E3B32]"
                >
                  {ing.name}
                  {ing.doseMg ? ` ${ing.doseMg}mg` : ''}（{ing.role}）
                </span>
              ))}
            </div>
            <p className="text-[11px] text-[#3B544B] leading-relaxed">
              💡 老人一句话重点：{inspectedDrug.elderlyTip}
            </p>
          </div>
        )}

        {/* Lifestyle & diet risk factor toggles */}
        <div className="border-t border-[#F0EDE5] pt-3">
          <p className="mb-2 text-[11px] font-bold text-[#5A6762]">
            叠加日常饮食 / 特殊状态（点选实时重算风险）：
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {LIFESTYLE_FACTORS.map((factor) => {
              const active = selectedFactors.includes(factor.id);
              return (
                <button
                  key={factor.id}
                  type="button"
                  onClick={() => onToggleFactor(factor.id)}
                  aria-pressed={active}
                  className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition active:scale-[0.98] cursor-pointer ${
                    active
                      ? 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]'
                      : 'border-[#E6E3DA] bg-[#FAFAF7] text-[#3A4843] hover:border-[#0D7C66]/40'
                  }`}
                >
                  <span className="truncate">{factor.shortLabel}</span>
                  <span
                    className={`ml-1.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] ${
                      active
                        ? 'bg-[#DC2626] text-white'
                        : 'border border-[#C9C6BC] bg-white'
                    }`}
                  >
                    {active && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Full 38-Drug Quick Search & Picker */}
      <section className="rounded-2xl border border-[#E6E3DA] bg-white p-3.5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h2
            className={`font-bold text-[#1A2420] ${
              elderlyMode ? 'text-[17px]' : 'text-[14px]'
            }`}
          >
            中国家庭常备药库（{DRUGS.length} 种）
          </h2>
          <span className="text-[11px] text-[#0D7C66] font-semibold">
            点选即加入排查
          </span>
        </div>

        {/* Search box */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8984]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜药名、别名或成分（如：999、头孢、对乙酰氨基酚）"
            className="w-full rounded-xl border border-[#E2DFD6] bg-[#FAFAF7] py-2.5 pl-9 pr-8 text-xs text-[#1A2420] placeholder:text-[#8A9691] focus:border-[#0D7C66] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="清除搜索"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7C8984] hover:text-[#1A2420] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Category filter tabs */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-[#0D7C66] text-white'
                : 'bg-[#F2F0E9] text-[#4C5A55] hover:bg-[#E7E4DC]'
            }`}
          >
            全部 ({DRUGS.length})
          </button>
          {(Object.keys(DRUG_CATEGORY_META) as DrugCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                activeCategory === cat
                  ? 'bg-[#0D7C66] text-white'
                  : 'bg-[#F2F0E9] text-[#4C5A55] hover:bg-[#E7E4DC]'
              }`}
            >
              {DRUG_CATEGORY_META[cat].shortLabel}
            </button>
          ))}
        </div>

        {/* Drug grid */}
        <div className="max-h-[300px] overflow-y-auto app-scroll space-y-1.5 pr-0.5">
          {filteredDrugs.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#7A8782]">
              未找到匹配药品，试试搜索通用名（如「布洛芬」「氨氯地平」）
            </p>
          ) : (
            filteredDrugs.map((drug) => {
              const selected = selectedDrugIds.includes(drug.id);
              const ingSummary = drug.activeIngredients
                .slice(0, 2)
                .map((i) => i.name)
                .join(' · ');

              return (
                <button
                  key={drug.id}
                  type="button"
                  onClick={() => onToggleDrug(drug.id)}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition active:scale-[0.99] cursor-pointer ${
                    selected
                      ? 'border-[#0D7C66] bg-[#ECF7F4]/80'
                      : 'border-[#ECE9E0] bg-[#FAFAF7]/70 hover:border-[#0D7C66]/40 hover:bg-white'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`truncate font-bold text-[#1A2420] ${
                          elderlyMode ? 'text-[15px]' : 'text-[13px]'
                        }`}
                      >
                        {drug.brandName}
                      </span>
                      <span className="shrink-0 rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-medium text-[#52605B]">
                        {drug.otcType}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#5F6D68]">
                      有效成分：{ingSummary}
                    </p>
                  </div>
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition ${
                      selected
                        ? 'border-[#0D7C66] bg-[#0D7C66] text-white'
                        : 'border-[#D5D2C8] bg-white text-[#52605B]'
                    }`}
                  >
                    {selected ? (
                      <Check className="h-4 w-4" strokeWidth={2.5} />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* 6. Practical Dosing Tips */}
      {analysis.dosingTips.length > 0 && (
        <section className="rounded-2xl border border-[#E6E3DA] bg-white p-3.5 shadow-2xs space-y-2">
          <div className="flex items-center gap-1.5">
            <Clock3 className="h-4 w-4 text-[#0D7C66]" />
            <h2
              className={`font-bold text-[#1A2420] ${
                elderlyMode ? 'text-[16px]' : 'text-[13px]'
              }`}
            >
              规范服药时机备忘
            </h2>
          </div>
          <ul className="space-y-1.5">
            {analysis.dosingTips.map((item) => (
              <li
                key={item.drugId}
                className={`rounded-xl bg-[#FAFAF7] px-3 py-2 text-[#2E3C37] leading-relaxed ${
                  elderlyMode ? 'text-[15px]' : 'text-xs'
                }`}
              >
                <span className="font-bold text-[#0D7C66]">
                  {item.drugName.split('（')[0]}：
                </span>
                {item.tip}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Standard Clinical Disclaimer */}
      <footer className="rounded-xl border border-[#E6E3DA] bg-[#F7F6F1] px-3 py-2.5 text-[11px] leading-relaxed text-[#64726D]">
        ⚕️ {analysis.disclaimer}
      </footer>

      <BoxScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onConfirmDrugs={handleScannerConfirm}
      />
    </div>
  );
}
