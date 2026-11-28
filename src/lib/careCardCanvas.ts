import { DRUG_MAP } from '../data/drugs';
import type { ElderlyScheduleItem, TimeSlotKey } from '../types/medication';

const SLOT_ORDER: TimeSlotKey[] = ['morning', 'noon', 'evening', 'bedtime'];

const SLOT_STYLES: Record<
  TimeSlotKey,
  { title: string; timeRange: string; bg: string; badgeBg: string; accent: string }
> = {
  morning: {
    title: '早上 · 早饭时段',
    timeRange: '07:00 - 08:30',
    bg: '#F0FAF7',
    badgeBg: '#0D7C66',
    accent: '#095E4D',
  },
  noon: {
    title: '中午 · 午饭时段',
    timeRange: '11:30 - 13:00',
    bg: '#FFFBEB',
    badgeBg: '#D97706',
    accent: '#92400E',
  },
  evening: {
    title: '晚上 · 晚饭时段',
    timeRange: '17:30 - 19:30',
    bg: '#EFF6FF',
    badgeBg: '#1D4ED8',
    accent: '#1E3A8A',
  },
  bedtime: {
    title: '睡前 · 安眠前',
    timeRange: '21:00 - 22:00',
    bg: '#F5F3FF',
    badgeBg: '#6D28D9',
    accent: '#4C1D95',
  },
};

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapChineseText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  let current = '';
  for (const ch of text) {
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface CareCardOptions {
  recipientTitle: string;
  items: ElderlyScheduleItem[];
  familyNote?: string;
}

/**
 * Draws a crisp 2x Retina Family Care Card PNG via HTML5 Canvas.
 * Returns a data URL ('image/png') ready for preview & download.
 */
export function generateCareCardPngDataUrl(options: CareCardOptions): string {
  const width = 750;
  const padX = 40;
  const contentWidth = width - padX * 2;
  const fontStack =
    '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif';

  // Group items by slot
  const grouped = SLOT_ORDER.map((slot) => ({
    slot,
    items: options.items.filter((i) => i.slot === slot),
  })).filter((g) => g.items.length > 0);

  // Collect unique dietary/safety cautions from drug knowledge base
  const cautionsSet = new Set<string>();
  for (const item of options.items) {
    if (item.cautionNote?.trim()) {
      cautionsSet.add(item.cautionNote.trim());
    } else if (item.drugId && DRUG_MAP[item.drugId]) {
      const drug = DRUG_MAP[item.drugId];
      if (drug.elderlyTip) {
        cautionsSet.add(`${drug.brandName.split('（')[0]}：${drug.elderlyTip}`);
      }
    }
  }
  const cautions = Array.from(cautionsSet).slice(0, 4);

  // Use a scratch canvas first to compute exact dynamic height
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) {
    throw new Error('当前浏览器不支持 Canvas 绘图');
  }

  let totalHeight = 200; // Top emerald header
  totalHeight += 28;

  for (const group of grouped) {
    totalHeight += 62; // slot header
    for (const item of group.items) {
      mctx.font = `700 28px ${fontStack}`;
      const nameLines = wrapChineseText(mctx, item.drugName, contentWidth - 190);
      totalHeight += Math.max(1, nameLines.length) * 38 + 46;
    }
    totalHeight += 28; // group bottom gap
  }

  if (grouped.length === 0) {
    totalHeight += 120;
  }

  // Caution box height calculation
  let cautionLinesAll: string[] = [];
  if (cautions.length > 0) {
    mctx.font = `500 23px ${fontStack}`;
    for (const c of cautions) {
      const wrapped = wrapChineseText(mctx, `• ${c}`, contentWidth - 56);
      cautionLinesAll = cautionLinesAll.concat(wrapped);
    }
    totalHeight += 76 + cautionLinesAll.length * 34 + 34;
  }

  if (options.familyNote?.trim()) {
    totalHeight += 96;
  }

  totalHeight += 116; // Footer

  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = totalHeight * dpr;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 上下文初始化失败');
  }
  ctx.scale(dpr, dpr);

  // Warm porcelain background
  ctx.fillStyle = '#F7F6F1';
  ctx.fillRect(0, 0, width, totalHeight);

  // Top Header Banner
  const headerGrad = ctx.createLinearGradient(0, 0, width, 190);
  headerGrad.addColorStop(0, '#0D7C66');
  headerGrad.addColorStop(1, '#095D4C');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, width, 188);

  // Subtle decorative circle on right of header
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.beginPath();
  ctx.arc(width - 70, 50, 120, 0, Math.PI * 2);
  ctx.fill();

  // Brand pill
  drawRoundRect(ctx, padX, 34, 210, 36, 18);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 18px ${fontStack}`;
  ctx.fillText('药安心 · 适老用药关怀卡', padX + 16, 58);

  // Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 38px ${fontStack}`;
  ctx.fillText(options.recipientTitle || '给爸妈的每日吃药单', padX, 122);

  // Date subtitle
  const today = new Date();
  const dateStr = `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日 生成 · 建议发给家人或打印贴于药箱`;
  ctx.fillStyle = 'rgba(236, 247, 244, 0.92)';
  ctx.font = `500 20px ${fontStack}`;
  ctx.fillText(dateStr, padX, 160);

  let y = 216;

  // Draw time slot blocks
  for (const group of grouped) {
    const st = SLOT_STYLES[group.slot];

    // Calculate card height
    let cardH = 62;
    const measuredItems = group.items.map((item) => {
      ctx.font = `700 28px ${fontStack}`;
      const lines = wrapChineseText(ctx, item.drugName, contentWidth - 190);
      const rowH = Math.max(1, lines.length) * 38 + 46;
      cardH += rowH;
      return { item, lines, rowH };
    });

    // Outer card
    drawRoundRect(ctx, padX, y, contentWidth, cardH, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E5E3DC';
    ctx.stroke();

    // Slot Header Strip
    drawRoundRect(ctx, padX, y, contentWidth, 56, 22);
    ctx.fillStyle = st.bg;
    ctx.fill();
    ctx.fillRect(padX, y + 34, contentWidth, 22);

    // Pill badge
    drawRoundRect(ctx, padX + 20, y + 12, 168, 32, 16);
    ctx.fillStyle = st.badgeBg;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 19px ${fontStack}`;
    ctx.fillText(st.title, padX + 34, y + 34);

    // Time range on right
    ctx.fillStyle = st.accent;
    ctx.font = `600 19px ${fontStack}`;
    const timeW = ctx.measureText(st.timeRange).width;
    ctx.fillText(st.timeRange, padX + contentWidth - timeW - 22, y + 34);

    let itemY = y + 72;
    measuredItems.forEach(({ item, lines, rowH }, idx) => {
      if (idx > 0) {
        ctx.strokeStyle = '#EFECE5';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX + 22, itemY - 10);
        ctx.lineTo(padX + contentWidth - 22, itemY - 10);
        ctx.stroke();
      }

      // Drug name
      ctx.fillStyle = '#18201D';
      ctx.font = `700 28px ${fontStack}`;
      lines.forEach((line, lIdx) => {
        ctx.fillText(line, padX + 24, itemY + 24 + lIdx * 36);
      });

      // Dosage pill on right
      const doseText = item.dosageText || '每次1片';
      ctx.font = `700 22px ${fontStack}`;
      const doseW = Math.min(148, ctx.measureText(doseText).width + 28);
      drawRoundRect(ctx, padX + contentWidth - doseW - 22, itemY - 2, doseW, 38, 12);
      ctx.fillStyle = '#ECF7F4';
      ctx.fill();
      ctx.fillStyle = '#0D7C66';
      ctx.fillText(doseText, padX + contentWidth - doseW - 8, itemY + 24);

      // Meal note below name
      const noteY = itemY + Math.max(1, lines.length) * 36 + 18;
      ctx.fillStyle = '#4B5563';
      ctx.font = `500 21px ${fontStack}`;
      ctx.fillText(`服法：${item.mealNote}`, padX + 24, noteY);

      itemY += rowH;
    });

    y += cardH + 22;
  }

  // Red Cautions Box
  if (cautionLinesAll.length > 0) {
    const boxH = 68 + cautionLinesAll.length * 34 + 18;
    drawRoundRect(ctx, padX, y, contentWidth, boxH, 20);
    ctx.fillStyle = '#FEF2F2';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#FECACA';
    ctx.stroke();

    ctx.fillStyle = '#B91C1C';
    ctx.font = `800 24px ${fontStack}`;
    ctx.fillText('⚠️ 重要忌口与安全提醒（请务必留心）', padX + 24, y + 40);

    ctx.fillStyle = '#7F1D1D';
    ctx.font = `500 22px ${fontStack}`;
    cautionLinesAll.forEach((line, idx) => {
      ctx.fillText(line, padX + 24, y + 78 + idx * 34);
    });

    y += boxH + 22;
  }

  // Warm Family Note
  if (options.familyNote?.trim()) {
    drawRoundRect(ctx, padX, y, contentWidth, 74, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#D6E8E2';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#0D7C66';
    ctx.font = `700 21px ${fontStack}`;
    ctx.fillText(`家人叮嘱：${options.familyNote.trim().slice(0, 26)}`, padX + 22, y + 44);
    y += 92;
  }

  // Footer
  ctx.fillStyle = '#6B7280';
  ctx.font = `500 17px ${fontStack}`;
  ctx.fillText(
    '声明：本卡仅供家庭日常服药提醒辅助，调整药量或停药请务必遵医嘱。',
    padX,
    y + 28,
  );
  ctx.fillStyle = '#0D7C66';
  ctx.font = `700 18px ${fontStack}`;
  ctx.fillText('药安心 · 家庭用药安全与适老提醒助手', padX, y + 60);

  return canvas.toDataURL('image/png');
}
