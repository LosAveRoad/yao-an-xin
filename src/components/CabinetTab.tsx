import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ClipboardCopy,
  Download,
  Edit3,
  FileText,
  Minus,
  Plus,
  Radar,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { DRUG_MAP, DRUGS } from '../data/drugs';
import {
  addDaysYmd,
  classifyExpiry,
  formatRestockCleanupReport,
} from '../lib/cabinetUtils';
import type { CabinetItem } from '../types/medication';

interface CabinetTabProps {
  items: CabinetItem[];
  elderlyMode: boolean;
  onAddItem: (item: Omit<CabinetItem, 'id'>) => void;
  onUpdateItem: (item: CabinetItem) => void;
  onDeleteItem: (id: string) => void;
  onResetDefault: () => void;
  onSendToRadar: (drugIds: string[]) => void;
}

const OWNERS: Array<'全部' | CabinetItem['owner']> = [
  '全部',
  '全家共用',
  '爸爸',
  '妈妈',
  '爷爷奶奶',
  '孩子',
];

const UNITS: CabinetItem['unit'][] = ['片', '粒', '袋', '支', '瓶'];
const LOCATIONS: CabinetItem['location'][] = [
  '客厅药箱',
  '床头常用',
  '冰箱冷藏',
  '随身包',
];

export function CabinetTab({
  items,
  elderlyMode,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onResetDefault,
  onSendToRadar,
}: CabinetTabProps) {
  const [ownerFilter, setOwnerFilter] = useState<'全部' | CabinetItem['owner']>('全部');
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CabinetItem | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);

  // Form states
  const [selectedPresetDrugId, setSelectedPresetDrugId] = useState<string>('');
  const [customName, setCustomName] = useState('');
  const [owner, setOwner] = useState<CabinetItem['owner']>('全家共用');
  const [expiryDate, setExpiryDate] = useState(() => addDaysYmd(new Date(), 180));
  const [remainingCount, setRemainingCount] = useState(12);
  const [unit, setUnit] = useState<CabinetItem['unit']>('片');
  const [location, setLocation] = useState<CabinetItem['location']>('客厅药箱');
  const [notes, setNotes] = useState('');

  const enrichedItems = useMemo(() => {
    const today = new Date();
    return items
      .map((item) => ({
        item,
        expiry: classifyExpiry(item.expiryDate, today),
      }))
      .sort((a, b) => a.expiry.daysRemaining - b.expiry.daysRemaining);
  }, [items]);

  const counts = useMemo(() => {
    let expired = 0;
    let soon = 0;
    for (const row of enrichedItems) {
      if (row.expiry.status === 'expired') expired += 1;
      else if (row.expiry.status === 'expiring_soon') soon += 1;
    }
    return { total: items.length, expired, soon };
  }, [enrichedItems, items.length]);

  const visibleItems = useMemo(() => {
    if (ownerFilter === '全部') return enrichedItems;
    return enrichedItems.filter((r) => r.item.owner === ownerFilter);
  }, [enrichedItems, ownerFilter]);

  const openCreateForm = () => {
    setEditingItem(null);
    setSelectedPresetDrugId('');
    setCustomName('');
    setOwner(ownerFilter === '全部' ? '全家共用' : ownerFilter);
    setExpiryDate(addDaysYmd(new Date(), 180));
    setRemainingCount(12);
    setUnit('片');
    setLocation('客厅药箱');
    setNotes('');
    setFormOpen(true);
  };

  const openEditForm = (item: CabinetItem) => {
    setEditingItem(item);
    setSelectedPresetDrugId(item.drugId ?? '');
    setCustomName(item.customName);
    setOwner(item.owner);
    setExpiryDate(item.expiryDate);
    setRemainingCount(item.remainingCount);
    setUnit(item.unit);
    setLocation(item.location);
    setNotes(item.notes ?? '');
    setFormOpen(true);
  };

  const handleSelectPresetDrug = (drugId: string) => {
    setSelectedPresetDrugId(drugId);
    const drug = DRUG_MAP[drugId];
    if (drug) {
      setCustomName(drug.brandName);
      setNotes(drug.elderlyTip);
      if (drug.brandName.includes('颗粒') || drug.brandName.includes('散')) {
        setUnit('袋');
      } else if (drug.brandName.includes('水')) {
        setUnit('支');
      } else if (drug.brandName.includes('胶囊')) {
        setUnit('粒');
      } else {
        setUnit('片');
      }
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customName.trim();
    if (!trimmedName) return;

    const drug = selectedPresetDrugId ? DRUG_MAP[selectedPresetDrugId] : undefined;
    const payload: Omit<CabinetItem, 'id'> = {
      drugId: drug?.id,
      customName: trimmedName,
      genericSubtitle: drug
        ? drug.activeIngredients.map((i) => i.name).slice(0, 2).join(' · ')
        : '自定义家庭常备药',
      owner,
      expiryDate,
      remainingCount: Math.max(0, Number(remainingCount) || 0),
      unit,
      location,
      notes: notes.trim() || undefined,
    };

    if (editingItem) {
      onUpdateItem({ ...payload, id: editingItem.id });
    } else {
      onAddItem(payload);
    }
    setFormOpen(false);
  };

  const handleAdjustCount = (item: CabinetItem, delta: number) => {
    onUpdateItem({
      ...item,
      remainingCount: Math.max(0, item.remainingCount + delta),
    });
  };

  const radarDrugIds = useMemo(() => {
    const validLinked = visibleItems
      .filter((r) => r.expiry.status !== 'expired' && Boolean(r.item.drugId))
      .map((r) => r.item.drugId as string);
    return Array.from(new Set(validLinked));
  }, [visibleItems]);

  const reportText = useMemo(() => formatRestockCleanupReport(items), [items]);

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopiedToast(true);
      window.setTimeout(() => setCopiedToast(false), 2000);
    } catch {
      // Fallback copy via temporary textarea
      const ta = document.createElement('textarea');
      ta.value = reportText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedToast(true);
      window.setTimeout(() => setCopiedToast(false), 2000);
    }
  };

  const handleDownloadReport = () => {
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `药安心-家庭药箱整理补货清单-${addDaysYmd(new Date(), 0)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 px-3.5 pb-6 pt-3">
      {/* 1. Expiry Guardian Summary Cards */}
      <section className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-[#E6E3DA] bg-white p-3 text-center">
          <p className="text-[11px] font-semibold text-[#606E69]">在管药品</p>
          <p className="mt-1 text-2xl font-extrabold text-[#1A2420] tabular-nums">
            {counts.total}
          </p>
          <p className="text-[10px] text-[#7D8A85]">本地自动保存</p>
        </div>

        <div
          className={`rounded-2xl border p-3 text-center ${
            counts.expired > 0
              ? 'border-[#FECACA] bg-[#FEF2F2]'
              : 'border-[#E6E3DA] bg-white'
          }`}
        >
          <p className="text-[11px] font-semibold text-[#991B1B]">已过期</p>
          <p className="mt-1 text-2xl font-extrabold text-[#DC2626] tabular-nums">
            {counts.expired}
          </p>
          <p className="text-[10px] text-[#B91C1C]">严禁继续服用</p>
        </div>

        <div
          className={`rounded-2xl border p-3 text-center ${
            counts.soon > 0
              ? 'border-[#FDE68A] bg-[#FFFBEB]'
              : 'border-[#E6E3DA] bg-white'
          }`}
        >
          <p className="text-[11px] font-semibold text-[#92400E]">30天临期</p>
          <p className="mt-1 text-2xl font-extrabold text-[#D97706] tabular-nums">
            {counts.soon}
          </p>
          <p className="text-[10px] text-[#B45309]">建议提前更换</p>
        </div>
      </section>

      {/* 2. Primary Action Bar */}
      <section className="flex gap-2">
        <button
          type="button"
          onClick={openCreateForm}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0D7C66] py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#095E4D] active:scale-[0.99] transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>录入家庭药品</span>
        </button>

        <button
          type="button"
          onClick={() => setReportModalOpen(true)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#0D7C66]/40 bg-[#ECF7F4] py-2.5 text-xs font-bold text-[#0D7C66] hover:bg-[#DEF2EC] active:scale-[0.99] transition cursor-pointer"
        >
          <FileText className="h-4 w-4" />
          <span>导出清理/补货单</span>
        </button>
      </section>

      {/* 3. Family Member Filter + One-click Radar Bridge */}
      <section className="space-y-2.5">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {OWNERS.map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOwnerFilter(o)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                ownerFilter === o
                  ? 'bg-[#1A2420] text-white'
                  : 'bg-white border border-[#E6E3DA] text-[#4C5954]'
              }`}
            >
              {o}
            </button>
          ))}
        </div>

        {radarDrugIds.length >= 2 && (
          <button
            type="button"
            onClick={() => onSendToRadar(radarDrugIds)}
            className="flex w-full items-center justify-between rounded-xl border border-[#CDE9E1] bg-white px-3.5 py-2.5 text-left shadow-2xs hover:border-[#0D7C66] transition cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Radar className="h-4.5 w-4.5 text-[#0D7C66] shrink-0" />
              <span className="text-xs font-bold text-[#143D33] truncate">
                一键排查「{ownerFilter}」效期内 {radarDrugIds.length} 种药是否存在冲突
              </span>
            </div>
            <span className="shrink-0 rounded-full bg-[#0D7C66] px-2.5 py-0.5 text-[11px] font-bold text-white">
              去雷达 →
            </span>
          </button>
        )}
      </section>

      {/* 4. Medicine Cabinet Cards */}
      <section className="space-y-2.5">
        {visibleItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6D3C9] bg-white py-10 text-center space-y-2">
            <p className="text-sm font-semibold text-[#53605B]">
              「{ownerFilter}」暂未录入药品
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="rounded-full bg-[#0D7C66] px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              立即添加第一盒药
            </button>
          </div>
        ) : (
          visibleItems.map(({ item, expiry }) => {
            const isExpired = expiry.status === 'expired';
            const isSoon = expiry.status === 'expiring_soon';
            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-3.5 shadow-2xs transition ${
                  isExpired
                    ? 'border-[#FCA5A5] bg-[#FEF2F2]/75'
                    : isSoon
                      ? 'border-[#FCD34D] bg-[#FFFBEB]/75'
                      : 'border-[#E6E3DA] bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                          isExpired
                            ? 'bg-[#DC2626] text-white'
                            : isSoon
                              ? 'bg-[#D97706] text-white'
                              : 'bg-[#ECFDF5] text-[#047857]'
                        }`}
                      >
                        {expiry.label}
                      </span>
                      <span className="rounded-md bg-black/6 px-1.5 py-0.5 text-[11px] font-semibold text-[#3C4A45]">
                        {item.owner}
                      </span>
                      <span className="text-[11px] text-[#6A7772]">
                        {item.location}
                      </span>
                    </div>

                    <h3
                      className={`font-bold text-[#1A2420] leading-snug ${
                        elderlyMode ? 'text-[17px]' : 'text-[14px]'
                      }`}
                    >
                      {item.customName}
                    </h3>
                    {item.genericSubtitle && (
                      <p className="mt-0.5 text-[11px] text-[#5D6B66]">
                        {item.genericSubtitle}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(item)}
                      aria-label={`编辑 ${item.customName}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-black/10 bg-white text-[#4E5C57] hover:text-[#0D7C66] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`删除 ${item.customName}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-black/10 bg-white text-[#4E5C57] hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {item.notes && (
                  <p className="mt-2 rounded-lg bg-white/75 px-2.5 py-1.5 text-[11px] text-[#45534E] border border-black/5">
                    {isExpired && (
                      <AlertCircle className="mr-1 inline h-3.5 w-3.5 text-[#DC2626]" />
                    )}
                    {item.notes}
                  </p>
                )}

                <div className="mt-2.5 flex items-center justify-between border-t border-black/6 pt-2.5">
                  <span className="text-[11px] font-medium text-[#5A6762] tabular-nums">
                    有效期至：{item.expiryDate}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-[#687570]">余量</span>
                    <button
                      type="button"
                      onClick={() => handleAdjustCount(item, -1)}
                      aria-label="减少余量"
                      className="flex h-6 w-6 items-center justify-center rounded-md border border-[#D4D1C7] bg-white text-[#2E3C37] active:scale-95 cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span
                      className={`min-w-[44px] text-center text-xs font-extrabold tabular-nums ${
                        item.remainingCount <= 4 ? 'text-[#D97706]' : 'text-[#1A2420]'
                      }`}
                    >
                      {item.remainingCount} {item.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAdjustCount(item, 1)}
                      aria-label="增加余量"
                      className="flex h-6 w-6 items-center justify-center rounded-md border border-[#D4D1C7] bg-white text-[#2E3C37] active:scale-95 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Restore sample cabinet link */}
      <div className="flex justify-center pt-1">
        <button
          type="button"
          onClick={onResetDefault}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#75837E] hover:text-[#0D7C66] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          恢复示范家庭药箱数据
        </button>
      </div>

      {/* Add / Edit Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingItem ? '编辑药箱药品' : '录入家庭药品'}
        >
          <form
            onSubmit={handleSubmitForm}
            className="w-full max-w-[430px] rounded-t-3xl sm:rounded-3xl bg-[#FAFAF7] shadow-2xl border border-[#E6E3DA] max-h-[88dvh] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#E6E3DA] bg-white px-4 py-3">
              <h2 className="text-[15px] font-bold text-[#1A2420]">
                {editingItem ? '编辑药箱记录' : '录入家庭药箱'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F2F0E9] text-[#4C5954] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto app-scroll p-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                  从 38 种常备药库快速关联（可选）
                </label>
                <select
                  value={selectedPresetDrugId}
                  onChange={(e) => handleSelectPresetDrug(e.target.value)}
                  className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs text-[#1A2420] focus:border-[#0D7C66] focus:outline-none"
                >
                  <option value="">-- 手动输入自定义药品 --</option>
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
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="例如：999感冒灵颗粒"
                  className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs text-[#1A2420] focus:border-[#0D7C66] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                    使用成员
                  </label>
                  <select
                    value={owner}
                    onChange={(e) =>
                      setOwner(e.target.value as CabinetItem['owner'])
                    }
                    className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs text-[#1A2420]"
                  >
                    {OWNERS.filter((o) => o !== '全部').map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                    存放位置
                  </label>
                  <select
                    value={location}
                    onChange={(e) =>
                      setLocation(e.target.value as CabinetItem['location'])
                    }
                    className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs text-[#1A2420]"
                  >
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                    有效期至 *
                  </label>
                  <input
                    type="date"
                    required
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs text-[#1A2420]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                    剩余数量与单位
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={remainingCount}
                      onChange={(e) => setRemainingCount(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#DCD9D0] bg-white px-2.5 py-2 text-xs text-[#1A2420]"
                    />
                    <select
                      value={unit}
                      onChange={(e) =>
                        setUnit(e.target.value as CabinetItem['unit'])
                      }
                      className="rounded-xl border border-[#DCD9D0] bg-white px-2 py-2 text-xs text-[#1A2420]"
                    >
                      {UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                  家庭备注 / 忌口提醒
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="例如：每日早饭后1片，忌吃西柚"
                  className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs text-[#1A2420] focus:border-[#0D7C66] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0D7C66] py-2.5 text-sm font-bold text-white hover:bg-[#095E4D] cursor-pointer"
              >
                {editingItem ? '保存修改' : '确认存入药箱'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Export Cleanup / Restock Report Modal */}
      {reportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="药箱整理与补货清单"
        >
          <div className="w-full max-w-[430px] rounded-t-3xl sm:rounded-3xl bg-[#FAFAF7] shadow-2xl border border-[#E6E3DA] max-h-[85dvh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E6E3DA] bg-white px-4 py-3">
              <h2 className="text-[15px] font-bold text-[#1A2420]">
                药箱清理与补货清单
              </h2>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F2F0E9] text-[#4C5954] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto app-scroll p-4 space-y-3">
              <pre className="whitespace-pre-wrap rounded-2xl border border-[#E4E1D8] bg-white p-3.5 font-sans text-xs leading-relaxed text-[#24322D]">
                {reportText}
              </pre>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0D7C66] py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  {copiedToast ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>已复制可发家人群</span>
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="h-4 w-4" />
                      <span>一键复制发群</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[#0D7C66]/40 bg-[#ECF7F4] py-2.5 text-xs font-bold text-[#0D7C66] cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>下载 TXT 清单</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
