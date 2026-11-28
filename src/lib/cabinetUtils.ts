import type { CabinetItem, ExpiryStatus } from '../types/medication';

export interface ExpiryClassification {
  status: ExpiryStatus;
  daysRemaining: number;
  label: string;
}

function toMidnightUtcMs(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return Number.NaN;
  return Date.UTC(y, m - 1, d);
}

function formatDateYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysYmd(baseDate: Date, deltaDays: number): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  d.setDate(d.getDate() + deltaDays);
  return formatDateYmd(d);
}

/**
 * Classifies a medication expiry date against a reference date (default: today).
 * - < 0 days: 'expired' (已过期)
 * - 0..30 days: 'expiring_soon' (30天内临期)
 * - > 30 days: 'valid' (效期内)
 */
export function classifyExpiry(
  expiryDate: string,
  referenceDate: Date = new Date(),
): ExpiryClassification {
  const targetMs = toMidnightUtcMs(expiryDate);
  const refMs = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );

  if (Number.isNaN(targetMs)) {
    return {
      status: 'valid',
      daysRemaining: 999,
      label: '效期待核对',
    };
  }

  const diffDays = Math.round((targetMs - refMs) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      status: 'expired',
      daysRemaining: diffDays,
      label: `已过期 ${Math.abs(diffDays)} 天`,
    };
  }

  if (diffDays === 0) {
    return {
      status: 'expiring_soon',
      daysRemaining: 0,
      label: '今日到期',
    };
  }

  if (diffDays <= 30) {
    return {
      status: 'expiring_soon',
      daysRemaining: diffDays,
      label: `仅剩 ${diffDays} 天过期`,
    };
  }

  return {
    status: 'valid',
    daysRemaining: diffDays,
    label: `余 ${diffDays} 天`,
  };
}

export function buildDefaultCabinet(referenceDate: Date = new Date()): CabinetItem[] {
  return [
    {
      id: 'cab-1',
      drugId: 'cefixime',
      customName: '头孢克肟分散片（头孢三代）',
      genericSubtitle: '抗菌消炎 · 处方药',
      owner: '全家共用',
      expiryDate: addDaysYmd(referenceDate, -18),
      remainingCount: 4,
      unit: '片',
      location: '客厅药箱',
      notes: '去年冬天感冒余药，已过期请按有害垃圾清理',
    },
    {
      id: 'cab-2',
      drugId: '999-ganmaoling',
      customName: '999感冒灵颗粒',
      genericSubtitle: '含对乙酰氨基酚 · 氯苯那敏',
      owner: '全家共用',
      expiryDate: addDaysYmd(referenceDate, 14),
      remainingCount: 3,
      unit: '袋',
      location: '客厅药箱',
      notes: '临期且余量少，换季前建议更新',
    },
    {
      id: 'cab-3',
      drugId: 'smecta',
      customName: '思密达（蒙脱石散）',
      genericSubtitle: '肠胃止泻 · 需与其他药间隔2小时',
      owner: '全家共用',
      expiryDate: addDaysYmd(referenceDate, 24),
      remainingCount: 5,
      unit: '袋',
      location: '客厅药箱',
      notes: '即将到期，注意防潮保存',
    },
    {
      id: 'cab-4',
      drugId: 'amlodipine',
      customName: '络活喜（苯磺酸氨氯地平片）',
      genericSubtitle: '每日早1片 · 忌西柚',
      owner: '爸爸',
      expiryDate: addDaysYmd(referenceDate, 210),
      remainingCount: 16,
      unit: '片',
      location: '床头常用',
      notes: '每日早饭后固定1片',
    },
    {
      id: 'cab-5',
      drugId: 'aspirin',
      customName: '拜阿司匹灵（阿司匹林肠溶片）',
      genericSubtitle: '每日1片 · 餐前整片吞服',
      owner: '爸爸',
      expiryDate: addDaysYmd(referenceDate, 165),
      remainingCount: 19,
      unit: '片',
      location: '床头常用',
      notes: '不可掰开，切勿自行联用布洛芬',
    },
    {
      id: 'cab-6',
      drugId: 'metformin',
      customName: '格华止（盐酸二甲双胍片）',
      genericSubtitle: '随餐服用 · 严禁饮酒',
      owner: '妈妈',
      expiryDate: addDaysYmd(referenceDate, 240),
      remainingCount: 24,
      unit: '片',
      location: '客厅药箱',
      notes: '午晚餐随餐各1片',
    },
    {
      id: 'cab-7',
      drugId: 'huoxiang_water',
      customName: '藿香正气水（含酒精剂型）',
      genericSubtitle: '含40%~50%乙醇 · 禁配头孢',
      owner: '全家共用',
      expiryDate: addDaysYmd(referenceDate, 140),
      remainingCount: 6,
      unit: '支',
      location: '客厅药箱',
      notes: '建议下次替换为无酒精软胶囊更安全',
    },
  ];
}

export function formatRestockCleanupReport(
  items: CabinetItem[],
  referenceDate: Date = new Date(),
): string {
  const dateLabel = formatDateYmd(referenceDate);
  const expired: Array<{ item: CabinetItem; info: ExpiryClassification }> = [];
  const expiringSoon: Array<{ item: CabinetItem; info: ExpiryClassification }> = [];
  const lowStock: CabinetItem[] = [];

  for (const item of items) {
    const info = classifyExpiry(item.expiryDate, referenceDate);
    if (info.status === 'expired') {
      expired.push({ item, info });
    } else if (info.status === 'expiring_soon') {
      expiringSoon.push({ item, info });
    }
    if (info.status !== 'expired' && item.remainingCount <= 4) {
      lowStock.push(item);
    }
  }

  const lines: string[] = [
    `【药安心 · 家庭药箱整理与补货清单】`,
    `生成日期：${dateLabel} ｜ 在管药品共 ${items.length} 种`,
    '',
  ];

  if (expired.length > 0) {
    lines.push(`🔴 必须立即清理（已过期 ${expired.length} 种，严禁继续服用）：`);
    for (const { item, info } of expired) {
      lines.push(
        `  - ${item.customName}（${item.owner} · ${item.location}）：有效期 ${item.expiryDate}（${info.label}）`,
      );
    }
    lines.push('  * 提示：请拆除外包装毁形后投入「有害垃圾」或送交社区过期药回收箱。');
    lines.push('');
  } else {
    lines.push('✅ 暂无已过期药品。');
    lines.push('');
  }

  if (expiringSoon.length > 0) {
    lines.push(`🟠 30天内临期提醒（${expiringSoon.length} 种，建议提前更新）：`);
    for (const { item, info } of expiringSoon) {
      lines.push(
        `  - ${item.customName}（余 ${item.remainingCount}${item.unit}）：${item.expiryDate}（${info.label}）`,
      );
    }
    lines.push('');
  }

  if (lowStock.length > 0) {
    lines.push(`🛒 低库存建议补货（剩余 ≤ 4，共 ${lowStock.length} 种）：`);
    for (const item of lowStock) {
      lines.push(
        `  - ${item.customName}（${item.owner}）：仅剩 ${item.remainingCount}${item.unit}`,
      );
    }
    lines.push('');
  }

  lines.push('—— 由「药安心」家庭用药安全助手生成，用药请遵医嘱。');
  return lines.join('\n');
}
