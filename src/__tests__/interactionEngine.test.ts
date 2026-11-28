import { describe, expect, it } from 'vitest';
import { DRUGS } from '../data/drugs';
import { analyzeMedicationSafety } from '../lib/interactionEngine';

describe('Clinical Knowledge Base & Interaction Engine', () => {
  it('curates at least 36 real household drugs across all 6 categories', () => {
    expect(DRUGS.length).toBeGreaterThanOrEqual(36);
    const categories = new Set(DRUGS.map((d) => d.category));
    expect(categories.size).toBe(6);
  });

  it('detects RED duplicate active ingredient 对乙酰氨基酚 for 999感冒灵 + 泰诺', () => {
    const result = analyzeMedicationSafety(['999-ganmaoling', 'tylenol']);
    expect(result.overallLevel).toBe('red');
    const dupFinding = result.findings.find(
      (f) => f.category === 'duplicate_ingredient' && f.severity === 'red',
    );
    expect(dupFinding).toBeDefined();
    expect(dupFinding?.duplicateIngredientName).toContain('对乙酰氨基酚');

    const acetOverlap = result.overlaps.find((o) => o.canonicalKey === 'acetaminophen');
    expect(acetOverlap).toBeDefined();
    expect(acetOverlap?.totalDoseMgPerUnit).toBe(525); // 200mg + 325mg

    // Also flags AMBER duplicate 氯苯那敏
    const chlorOverlap = result.overlaps.find((o) => o.canonicalKey === 'chlorpheniramine');
    expect(chlorOverlap).toBeDefined();
    expect(chlorOverlap?.severity).toBe('amber');
  });

  it('detects RED fatal disulfiram interaction for 头孢呋辛 + 藿香正气水 (contains alcohol)', () => {
    const result = analyzeMedicationSafety(['cefuroxime', 'huoxiang_water']);
    expect(result.overallLevel).toBe('red');
    expect(
      result.findings.some(
        (f) => f.severity === 'red' && f.title.includes('双硫仑'),
      ),
    ).toBe(true);
  });

  it('detects RED fatal disulfiram alert for 甲硝唑 + active alcohol lifestyle factor', () => {
    const result = analyzeMedicationSafety(['metronidazole'], ['alcohol']);
    expect(result.overallLevel).toBe('red');
    expect(result.findings.some((f) => f.id === 'factor-alcohol-disulfiram')).toBe(true);
  });

  it('detects RED clopidogrel + omeprazole CYP2C19 inhibition and recommends pantoprazole', () => {
    const result = analyzeMedicationSafety(['clopidogrel', 'omeprazole']);
    expect(result.overallLevel).toBe('red');
    const finding = result.findings.find((f) => f.id === 'rule-clopidogrel-omeprazole');
    expect(finding).toBeDefined();
    expect(finding?.whatToDo).toContain('泮托拉唑');
  });

  it('returns GREEN when replacing omeprazole with pantoprazole alongside clopidogrel', () => {
    const result = analyzeMedicationSafety(['clopidogrel', 'pantoprazole']);
    expect(result.overallLevel).toBe('green');
    expect(result.findings).toHaveLength(0);
  });

  it('detects RED aspirin + ibuprofen antiplatelet antagonism & GI bleeding risk', () => {
    const result = analyzeMedicationSafety(['aspirin', 'ibuprofen']);
    expect(result.overallLevel).toBe('red');
    expect(result.findings.some((f) => f.id === 'rule-aspirin-ibuprofen')).toBe(true);
  });

  it('detects RED nitroglycerin + sildenafil fatal hypotension contraindication', () => {
    const result = analyzeMedicationSafety(['nitroglycerin', 'sildenafil']);
    expect(result.overallLevel).toBe('red');
    expect(result.findings.some((f) => f.id === 'rule-nitrate-pde5-fatal')).toBe(true);
  });

  it('detects RED warfarin + 复方丹参滴丸 severe bleeding risk', () => {
    const result = analyzeMedicationSafety(['warfarin', 'fufang_danshen']);
    expect(result.overallLevel).toBe('red');
    expect(result.findings.some((f) => f.id === 'rule-warfarin-tcm-bleed')).toBe(true);
  });

  it('surfaces AMBER grapefruit food warning for 氨氯地平, and escalates to RED if grapefruit is checked', () => {
    const passive = analyzeMedicationSafety(['amlodipine']);
    expect(passive.overallLevel).toBe('amber');
    expect(passive.findings.some((f) => f.id === 'food-grapefruit' && f.severity === 'amber')).toBe(
      true,
    );

    const active = analyzeMedicationSafety(['amlodipine'], ['grapefruit']);
    expect(active.overallLevel).toBe('red');
    expect(active.findings.some((f) => f.id === 'food-grapefruit' && f.severity === 'red')).toBe(
      true,
    );
  });

  it('detects AMBER 2-hour spacing warning when 蒙脱石散 is paired with any other medication', () => {
    const result = analyzeMedicationSafety(['smecta', 'amoxicillin']);
    expect(result.overallLevel).toBe('amber');
    const spacing = result.findings.find((f) => f.id === 'rule-adsorbent-spacing');
    expect(spacing).toBeDefined();
    expect(spacing?.title).toContain('2 小时');
  });

  it('returns GREEN for safe daily chronic combination (二甲双胍 + 阿卡波糖 + 维生素C)', () => {
    const result = analyzeMedicationSafety(['metformin', 'acarbose', 'vitamin_c']);
    expect(result.overallLevel).toBe('green');
    expect(result.findings).toHaveLength(0);
    expect(result.dosingTips).toHaveLength(3);
  });

  it('detects RED metformin + alcohol lactic acidosis warning', () => {
    const result = analyzeMedicationSafety(['metformin'], ['alcohol']);
    expect(result.overallLevel).toBe('red');
    expect(result.findings.some((f) => f.id === 'factor-alcohol-diabetes')).toBe(true);
  });

  it('detects AMBER chelation spacing for 左氧氟沙星 + 钙尔奇D', () => {
    const result = analyzeMedicationSafety(['levofloxacin', 'calcium_d3']);
    expect(result.overallLevel).toBe('amber');
    expect(result.findings.some((f) => f.id === 'rule-chelation-fluoroquinolone')).toBe(true);
  });

  it('detects RED dual QT prolongation for 阿奇霉素 + 吗丁啉', () => {
    const result = analyzeMedicationSafety(['azithromycin', 'domperidone']);
    expect(result.overallLevel).toBe('red');
    expect(result.findings.some((f) => f.id === 'rule-dual-qt-prolong')).toBe(true);
  });

  it('flags clinician-prescribed DAPT (阿司匹林 + 氯吡格雷) as nuanced AMBER rather than false-positive RED', () => {
    const result = analyzeMedicationSafety(['aspirin', 'clopidogrel']);
    expect(result.overallLevel).toBe('amber');
    expect(result.findings.some((f) => f.id === 'rule-dual-antiplatelet-dapt')).toBe(true);
  });

  it('detects RED pregnancy warning when 孕期/哺乳期 factor is combined with teratogenic drugs', () => {
    const result = analyzeMedicationSafety(['losartan'], ['pregnancy']);
    expect(result.overallLevel).toBe('red');
    expect(result.findings.some((f) => f.id === 'factor-pregnancy-caution')).toBe(true);
  });
});
