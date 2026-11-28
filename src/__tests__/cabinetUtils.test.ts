import { describe, expect, it } from 'vitest';
import {
  buildDefaultCabinet,
  classifyExpiry,
  formatRestockCleanupReport,
} from '../lib/cabinetUtils';

describe('Cabinet Expiry Classification & Report Utilities', () => {
  const refDate = new Date(2026, 10, 29); // 2026-11-29

  it('classifies expired, expiring-within-30-days, and valid medications accurately', () => {
    const expired = classifyExpiry('2026-11-20', refDate);
    expect(expired.status).toBe('expired');
    expect(expired.daysRemaining).toBe(-9);
    expect(expired.label).toContain('已过期 9 天');

    const today = classifyExpiry('2026-11-29', refDate);
    expect(today.status).toBe('expiring_soon');
    expect(today.daysRemaining).toBe(0);

    const soon = classifyExpiry('2026-12-29', refDate);
    expect(soon.status).toBe('expiring_soon');
    expect(soon.daysRemaining).toBe(30);

    const valid = classifyExpiry('2026-12-30', refDate);
    expect(valid.status).toBe('valid');
    expect(valid.daysRemaining).toBe(31);
  });

  it('pre-populates a realistic family cabinet with expired, expiring soon, and valid drugs', () => {
    const cabinet = buildDefaultCabinet(refDate);
    const statuses = cabinet.map((item) => classifyExpiry(item.expiryDate, refDate).status);
    expect(statuses).toContain('expired');
    expect(statuses).toContain('expiring_soon');
    expect(statuses).toContain('valid');
  });

  it('formats a clean Chinese cleanup & restock report with expired, expiring, and low-stock sections', () => {
    const cabinet = buildDefaultCabinet(refDate);
    const report = formatRestockCleanupReport(cabinet, refDate);
    expect(report).toContain('必须立即清理');
    expect(report).toContain('30天内临期提醒');
    expect(report).toContain('低库存建议补货');
    expect(report).toContain('头孢克肟');
    expect(report).toContain('999感冒灵');
  });
});
