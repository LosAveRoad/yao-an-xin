import { describe, expect, it } from 'vitest';
import {
  answerMedicationQuestion,
  extractEntitiesFromQuestion,
} from '../lib/qaEngine';

describe('Local Clinical Medication Q&A Engine', () => {
  it('resolves "吃头孢能喝藿香正气水吗？" to RED fatal disulfiram alert', () => {
    const res = answerMedicationQuestion('吃头孢能喝藿香正气水吗？');
    expect(res.verdict).toBe('red');
    expect(res.detectedDrugIds).toContain('cefuroxime');
    expect(res.detectedDrugIds).toContain('huoxiang_water');
    expect(res.structuredSections.some((s) => s.body.includes('双硫仑') || s.label.includes('双硫仑'))).toBe(
      true,
    );
  });

  it('resolves "999感冒灵和泰诺能一起吃吗？" to RED duplicate 对乙酰氨基酚 alert', () => {
    const res = answerMedicationQuestion('999感冒灵和泰诺能一起吃吗？');
    expect(res.verdict).toBe('red');
    expect(res.detectedDrugIds).toContain('999-ganmaoling');
    expect(res.detectedDrugIds).toContain('tylenol');
    expect(res.structuredSections.some((s) => s.label.includes('对乙酰氨基酚'))).toBe(true);
  });

  it('resolves "999感冒灵和布洛芬能一起吃吗？" to AMBER antipyretic overlap guidance', () => {
    const res = answerMedicationQuestion('999感冒灵和布洛芬能一起吃吗？');
    expect(res.verdict).toBe('amber');
    expect(res.detectedDrugIds).toContain('999-ganmaoling');
    expect(res.detectedDrugIds).toContain('ibuprofen');
  });

  it('resolves "吃降压药忌口什么？" with grapefruit, potassium salt, and vasoconstrictor cold med warnings', () => {
    const res = answerMedicationQuestion('吃降压药忌口什么？');
    expect(res.verdict).toBe('amber');
    const joined = res.structuredSections.map((s) => `${s.label} ${s.body}`).join('\n');
    expect(joined).toContain('西柚');
    expect(joined).toContain('低钠盐');
    expect(joined).toContain('伪麻黄碱');
  });

  it('resolves missed-dose and expired-drug general household scenarios accurately', () => {
    const missed = answerMedicationQuestion('老人漏服降压药怎么办，能补吃两片吗？');
    expect(missed.content).toContain('双倍');

    const expired = answerMedicationQuestion('家里的过期药还能吃吗？');
    expect(expired.verdict).toBe('red');
    expect(expired.structuredSections.some((s) => s.body.includes('硝酸甘油'))).toBe(true);
  });

  it('extracts drug + lifestyle factor cleanly for "吃二甲双胍能喝酒吗？"', () => {
    const entities = extractEntitiesFromQuestion('吃二甲双胍能喝酒吗？');
    expect(entities.drugIds).toContain('metformin');
    expect(entities.factors).toContain('alcohol');

    const res = answerMedicationQuestion('吃二甲双胍能喝酒吗？');
    expect(res.verdict).toBe('red');
    expect(res.structuredSections.some((s) => s.label.includes('乳酸酸中毒'))).toBe(true);
  });
});
