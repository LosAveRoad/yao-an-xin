export type DrugCategory =
  | 'cold_fever'
  | 'antibiotic'
  | 'cardio'
  | 'metabolic'
  | 'gi'
  | 'tcm_otc';

export type RiskLevel = 'red' | 'amber' | 'green';

export type LifestyleFactorId =
  | 'alcohol'
  | 'grapefruit'
  | 'driving'
  | 'pregnancy';

export interface ActiveIngredient {
  name: string;
  /** Canonical normalized ingredient key for duplicate detection */
  canonicalKey: string;
  /** Amount per unit dose in mg when applicable (for over-dose guidance) */
  doseMg?: number;
  role: string;
}

export interface DrugProfile {
  id: string;
  brandName: string;
  genericName: string;
  aliases: string[];
  category: DrugCategory;
  otcType: 'OTC甲' | 'OTC乙' | 'Rx处方药' | '保健/补剂';
  activeIngredients: ActiveIngredient[];
  /** Clinical semantic tags used by the deterministic interaction rules */
  tags: string[];
  standardDosage: string;
  timingGuidance: string;
  foodContraindications: string[];
  keyWarnings: string[];
  /** Short elderly-friendly plain-language summary */
  elderlyTip: string;
}

export interface LifestyleFactor {
  id: LifestyleFactorId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface PresetScenario {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  expectedTone: RiskLevel;
  drugIds: string[];
  factors?: LifestyleFactorId[];
}

export interface InteractionFinding {
  id: string;
  severity: 'red' | 'amber';
  category:
    | 'duplicate_ingredient'
    | 'drug_drug'
    | 'drug_food'
    | 'drug_lifestyle'
    | 'timing_spacing';
  title: string;
  involvedDrugIds: string[];
  involvedLabels: string[];
  duplicateIngredientName?: string;
  whyDangerous: string;
  whatToDo: string;
  clinicalReference: string;
}

export interface IngredientOverlap {
  canonicalKey: string;
  ingredientName: string;
  drugIds: string[];
  drugNames: string[];
  totalDoseMgPerUnit?: number;
  severity: 'red' | 'amber';
}

export interface SafetyAnalysisResult {
  overallLevel: RiskLevel;
  summaryTitle: string;
  summarySubtitle: string;
  findings: InteractionFinding[];
  overlaps: IngredientOverlap[];
  dosingTips: Array<{ drugId: string; drugName: string; tip: string }>;
  disclaimer: string;
}

export type ExpiryStatus = 'expired' | 'expiring_soon' | 'valid';

export interface CabinetItem {
  id: string;
  drugId?: string;
  customName: string;
  genericSubtitle?: string;
  owner: '全家共用' | '爸爸' | '妈妈' | '爷爷奶奶' | '孩子';
  expiryDate: string; // YYYY-MM-DD
  remainingCount: number;
  unit: '片' | '粒' | '袋' | '支' | '瓶';
  location: '客厅药箱' | '床头常用' | '冰箱冷藏' | '随身包';
  notes?: string;
}

export type TimeSlotKey = 'morning' | 'noon' | 'evening' | 'bedtime';

export interface ElderlyScheduleItem {
  id: string;
  slot: TimeSlotKey;
  drugId?: string;
  drugName: string;
  dosageText: string;
  mealNote: string;
  cautionNote?: string;
}

export interface QaMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  verdict?: RiskLevel;
  detectedDrugIds?: string[];
  structuredSections?: Array<{
    label: string;
    body: string;
    tone?: 'red' | 'amber' | 'green' | 'neutral';
  }>;
  sourceMode?: 'local_clinical' | 'custom_llm_guarded';
}

export interface CustomLlmConfig {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  model: string;
}

export type AppTab = 'radar' | 'cabinet' | 'elderly' | 'qa';
