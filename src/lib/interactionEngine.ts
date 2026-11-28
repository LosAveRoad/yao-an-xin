import { DRUG_MAP } from '../data/drugs';
import {
  DUPLICATE_INGREDIENT_RULES,
  MEDICAL_DISCLAIMER,
  PAIR_INTERACTION_RULES,
} from '../data/interactions';
import type {
  DrugProfile,
  IngredientOverlap,
  InteractionFinding,
  LifestyleFactorId,
  RiskLevel,
  SafetyAnalysisResult,
} from '../types/medication';

function uniqueDrugsFromIds(drugIds: string[]): DrugProfile[] {
  const seen = new Set<string>();
  const result: DrugProfile[] = [];
  for (const id of drugIds) {
    if (!seen.has(id) && DRUG_MAP[id]) {
      seen.add(id);
      result.push(DRUG_MAP[id]);
    }
  }
  return result;
}

export function analyzeMedicationSafety(
  drugIds: string[],
  factors: LifestyleFactorId[] = [],
): SafetyAnalysisResult {
  const drugs = uniqueDrugsFromIds(drugIds);
  const factorSet = new Set<LifestyleFactorId>(factors);

  if (drugs.length === 0) {
    return {
      overallLevel: 'green',
      summaryTitle: '请添加药品开始 10 秒安全排查',
      summarySubtitle: '可点击下方家庭常见药单模板，或搜索/拍药盒添加当前正在吃的药。',
      findings: [],
      overlaps: [],
      dosingTips: [],
      disclaimer: MEDICAL_DISCLAIMER,
    };
  }

  const findings: InteractionFinding[] = [];
  const overlaps: IngredientOverlap[] = [];
  const emittedIds = new Set<string>();

  const pushFinding = (finding: InteractionFinding) => {
    if (emittedIds.has(finding.id)) return;
    emittedIds.add(finding.id);
    findings.push(finding);
  };

  // 1. Detect duplicate active ingredients across selected drugs
  const ingredientBuckets = new Map<
    string,
    {
      name: string;
      drugs: DrugProfile[];
      totalDoseMg: number;
      hasDose: boolean;
    }
  >();

  for (const drug of drugs) {
    for (const ing of drug.activeIngredients) {
      const bucket = ingredientBuckets.get(ing.canonicalKey) ?? {
        name: ing.name,
        drugs: [],
        totalDoseMg: 0,
        hasDose: false,
      };
      if (!bucket.drugs.some((d) => d.id === drug.id)) {
        bucket.drugs.push(drug);
        if (typeof ing.doseMg === 'number') {
          bucket.totalDoseMg += ing.doseMg;
          bucket.hasDose = true;
        }
      }
      ingredientBuckets.set(ing.canonicalKey, bucket);
    }
  }

  for (const [canonicalKey, bucket] of ingredientBuckets.entries()) {
    if (bucket.drugs.length < 2) continue;

    const rule = DUPLICATE_INGREDIENT_RULES[canonicalKey];
    const severity: 'red' | 'amber' = rule?.severity ?? 'amber';
    const drugIdsInvolved = bucket.drugs.map((d) => d.id);
    const drugNamesInvolved = bucket.drugs.map((d) => d.brandName);

    overlaps.push({
      canonicalKey,
      ingredientName: rule?.displayName ?? bucket.name,
      drugIds: drugIdsInvolved,
      drugNames: drugNamesInvolved,
      totalDoseMgPerUnit: bucket.hasDose ? bucket.totalDoseMg : undefined,
      severity,
    });

    const doseDetail = bucket.hasDose
      ? `（同时吃1次就叠加摄入约 ${bucket.totalDoseMg}mg${
          rule?.dailyMaxMg ? `，成人单日上限为 ${rule.dailyMaxMg}mg` : ''
        }）`
      : '';

    pushFinding({
      id: `dup-${canonicalKey}`,
      severity,
      category: 'duplicate_ingredient',
      title: `重复有效成分「${rule?.displayName ?? bucket.name}」${
        severity === 'red' ? '过量伤肝/毒副作用高危' : '叠加副作用提醒'
      }`,
      involvedDrugIds: drugIdsInvolved,
      involvedLabels: drugNamesInvolved,
      duplicateIngredientName: rule?.displayName ?? bucket.name,
      whyDangerous:
        (rule?.whyDangerous ??
          `所选的多种药物均含有相同成分「${bucket.name}」，同时服用会造成隐形超量，加重不良反应与肝肾负担。`) +
        doseDetail,
      whatToDo:
        rule?.whatToDo ??
        '同类成分药物只需保留 1 种，请核对药盒背面成分表并咨询药师。',
      clinicalReference: rule?.clinicalReference ?? '重复用药成分核查规则',
    });
  }

  // 2. Pairwise clinical interaction rules
  for (const rule of PAIR_INTERACTION_RULES) {
    // Special wildcard spacing rule (e.g., 蒙脱石散 with any other oral drug)
    if (rule.tagB === '*') {
      const holders = drugs.filter((d) => d.tags.includes(rule.tagA));
      const others = drugs.filter((d) => !d.tags.includes(rule.tagA));
      if (holders.length > 0 && others.length > 0) {
        const allInvolved = [...holders, ...others];
        pushFinding({
          id: `rule-${rule.id}`,
          severity: rule.severity,
          category: rule.category,
          title: rule.title,
          involvedDrugIds: allInvolved.map((d) => d.id),
          involvedLabels: [
            ...holders.map((d) => d.brandName),
            ...others.map((d) => d.brandName),
          ],
          whyDangerous: rule.whyDangerous,
          whatToDo: rule.whatToDo,
          clinicalReference: rule.clinicalReference,
        });
      }
      continue;
    }

    // Same-tag duplicate class rule (e.g., 2 different cephalosporins or 2 QT-prolong drugs)
    if (rule.sameTagDuplicate) {
      const matched = drugs.filter((d) => d.tags.includes(rule.tagA));
      if (matched.length >= 2) {
        pushFinding({
          id: `rule-${rule.id}`,
          severity: rule.severity,
          category: rule.category,
          title: rule.title,
          involvedDrugIds: matched.map((d) => d.id),
          involvedLabels: matched.map((d) => d.brandName),
          whyDangerous: rule.whyDangerous,
          whatToDo: rule.whatToDo,
          clinicalReference: rule.clinicalReference,
        });
      }
      continue;
    }

    // Standard distinct A × B pair check
    const groupA = drugs.filter(
      (d) =>
        d.tags.includes(rule.tagA) &&
        (!rule.requireDrugIdA || d.id === rule.requireDrugIdA),
    );
    const groupB = drugs.filter(
      (d) =>
        d.tags.includes(rule.tagB) &&
        (!rule.requireDrugIdB || d.id === rule.requireDrugIdB),
    );

    const matchedA: DrugProfile[] = [];
    const matchedB: DrugProfile[] = [];

    for (const a of groupA) {
      for (const b of groupB) {
        if (a.id === b.id) continue;
        if (!matchedA.some((x) => x.id === a.id)) matchedA.push(a);
        if (!matchedB.some((x) => x.id === b.id)) matchedB.push(b);
      }
    }

    if (matchedA.length > 0 && matchedB.length > 0) {
      const combined = [...matchedA, ...matchedB].filter(
        (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx,
      );
      pushFinding({
        id: `rule-${rule.id}`,
        severity: rule.severity,
        category: rule.category,
        title: rule.title,
        involvedDrugIds: combined.map((d) => d.id),
        involvedLabels: combined.map((d) => d.brandName),
        whyDangerous: rule.whyDangerous,
        whatToDo: rule.whatToDo,
        clinicalReference: rule.clinicalReference,
      });
    }
  }

  // 3. Built-in Food & Lifestyle Contraindications
  // 3a. Grapefruit risk (proactive AMBER for any grapefruit_risk drug; RED if active grapefruit + CCB)
  const grapefruitDrugs = drugs.filter((d) => d.tags.includes('grapefruit_risk'));
  if (grapefruitDrugs.length > 0) {
    const hasCcb = grapefruitDrugs.some((d) => d.tags.includes('ccb'));
    const activeGrapefruit = factorSet.has('grapefruit');
    const severity: 'red' | 'amber' = activeGrapefruit && hasCcb ? 'red' : 'amber';

    pushFinding({
      id: 'food-grapefruit',
      severity,
      category: 'drug_food',
      title: activeGrapefruit
        ? `饮食冲突：${grapefruitDrugs.map((d) => d.brandName.split('（')[0]).join(' / ')} × 西柚/葡萄柚`
        : '饮食禁忌提醒：服药期间忌食西柚 / 西柚汁 / 杨枝甘露',
      involvedDrugIds: grapefruitDrugs.map((d) => d.id),
      involvedLabels: [
        ...grapefruitDrugs.map((d) => d.brandName),
        ...(activeGrapefruit ? ['西柚 / 葡萄柚'] : []),
      ],
      whyDangerous:
        '西柚中的呋喃香豆素会强力抑制肠道代谢酶 CYP3A4，导致氨氯地平、硝苯地平、阿托伐他汀等药物血药浓度成倍暴涨，可能引发严重低血压头晕跌倒或肌肉损伤。',
      whatToDo:
        '服药期间及前后 72 小时内避免食用西柚、西柚汁以及含西柚粒的茶饮（如杨枝甘露）。日常可放心食用普通甜橙或苹果替代。',
      clinicalReference: '食物-药物相互作用临床指南 · CYP3A4 西柚效应',
    });
  }

  // 3b. Active Alcohol lifestyle factor
  if (factorSet.has('alcohol')) {
    const disulfiramDrugs = drugs.filter((d) => d.tags.includes('disulfiram_risk'));
    if (disulfiramDrugs.length > 0) {
      pushFinding({
        id: 'factor-alcohol-disulfiram',
        severity: 'red',
        category: 'drug_lifestyle',
        title: '致命警报：头孢/甲硝唑期间严禁饮酒（双硫仑样反应）',
        involvedDrugIds: disulfiramDrugs.map((d) => d.id),
        involvedLabels: [...disulfiramDrugs.map((d) => d.brandName), '饮酒 / 含酒精食物'],
        whyDangerous:
          '头孢菌素及甲硝唑与酒精相遇会阻断乙醛分解，数分钟至半小时内即可爆发面部潮红、剧烈胸闷、呼吸困难、血压骤降甚至危及生命！',
        whatToDo:
          '立即绝对禁酒！服药期间及停药后至少 7 天内禁止饮用任何酒类，同时避开酒心巧克力、醪糟与含酒精藿香正气水。',
        clinicalReference: '国家药监局双硫仑样反应重点警示',
      });
    }

    const diabetesAlcoholDrugs = drugs.filter((d) =>
      d.tags.includes('lactic_acidosis_alcohol'),
    );
    if (diabetesAlcoholDrugs.length > 0) {
      pushFinding({
        id: 'factor-alcohol-diabetes',
        severity: 'red',
        category: 'drug_lifestyle',
        title: '高危警示：降糖药 × 饮酒（乳酸酸中毒与重度低血糖）',
        involvedDrugIds: diabetesAlcoholDrugs.map((d) => d.id),
        involvedLabels: [...diabetesAlcoholDrugs.map((d) => d.brandName), '饮酒'],
        whyDangerous:
          '酒精抑制肝脏糖异生并干扰乳酸清除，与二甲双胍联用可能诱发致命乳酸酸中毒，与格列美脲联用极易发生危险的夜间无症状低血糖昏迷。',
        whatToDo: '服用降糖药期间严格戒酒，切勿空腹饮酒；如已饮酒请密切监测血糖并准备急救含糖食品。',
        clinicalReference: '中国2型糖尿病防治指南 · 饮酒风险',
      });
    }

    const liverAlcoholDrugs = drugs.filter((d) => d.tags.includes('alcohol_liver_risk'));
    if (liverAlcoholDrugs.length > 0) {
      pushFinding({
        id: 'factor-alcohol-liver',
        severity: 'red',
        category: 'drug_lifestyle',
        title: '重度伤肝风险：含对乙酰氨基酚药物 × 饮酒',
        involvedDrugIds: liverAlcoholDrugs.map((d) => d.id),
        involvedLabels: [...liverAlcoholDrugs.map((d) => d.brandName), '饮酒'],
        whyDangerous:
          '酒精会加速对乙酰氨基酚转化为剧毒肝损伤代谢物，哪怕常规剂量感冒药配酒也可能导致急性肝衰竭。',
        whatToDo: '服感冒退烧药前后 48 小时内严格禁酒，多喝温水促进代谢。',
        clinicalReference: '药物性肝损伤诊治指南',
      });
    }

    const bleedAlcoholDrugs = drugs.filter(
      (d) =>
        d.tags.includes('gi_bleed_risk') ||
        d.tags.includes('anticoagulant') ||
        d.tags.includes('nitrate'),
    );
    if (bleedAlcoholDrugs.length > 0) {
      pushFinding({
        id: 'factor-alcohol-bleed-bp',
        severity: 'amber',
        category: 'drug_lifestyle',
        title: '饮酒禁忌：加重胃出血或体位性低血压风险',
        involvedDrugIds: bleedAlcoholDrugs.map((d) => d.id),
        involvedLabels: [...bleedAlcoholDrugs.map((d) => d.brandName), '饮酒'],
        whyDangerous:
          '酒精会直接刺激胃黏膜并与阿司匹林、布洛芬、华法林叠加出血风险，或与硝酸甘油叠加导致血压骤降晕倒。',
        whatToDo: '服药期间尽量戒酒，如出现胃痛、黑便或明显头晕立刻停酒就医。',
        clinicalReference: '心脑血管及消化道用药戒酒建议',
      });
    }
  }

  // 3c. Driving lifestyle factor
  if (factorSet.has('driving')) {
    const alcoholDriveDrugs = drugs.filter((d) =>
      d.tags.includes('driving_alcohol_risk'),
    );
    if (alcoholDriveDrugs.length > 0) {
      pushFinding({
        id: 'factor-driving-alcohol',
        severity: 'red',
        category: 'drug_lifestyle',
        title: '严禁驾车：藿香正气水含 40%~50% 酒精（易致酒驾）',
        involvedDrugIds: alcoholDriveDrugs.map((d) => d.id),
        involvedLabels: [...alcoholDriveDrugs.map((d) => d.brandName), '需开车出行'],
        whyDangerous:
          '饮用含酒精藿香正气水后口腔与血液酒精浓度瞬时飙升，不仅影响反应判断，交警呼气检测极易直接达到酒驾/醉驾标准。',
        whatToDo: '需要驾车时绝对不要喝含酒精藿香正气水，请改用「无酒精藿香正气软胶囊」。',
        clinicalReference: '交通安全与含乙醇制剂使用提示',
      });
    }

    const sedatingDrugs = drugs.filter((d) =>
      d.tags.includes('sedating_antihistamine'),
    );
    if (sedatingDrugs.length > 0) {
      pushFinding({
        id: 'factor-driving-sedating',
        severity: 'amber',
        category: 'drug_lifestyle',
        title: '药驾警示：所选感冒药含嗜睡成分（氯苯那敏/苯海拉明）',
        involvedDrugIds: sedatingDrugs.map((d) => d.id),
        involvedLabels: [...sedatingDrugs.map((d) => d.brandName), '需开车出行'],
        whyDangerous:
          '一代抗过敏成分会穿透血脑屏障引起明显困倦、视线模糊和刹车反应变慢，极易发生追尾事故。',
        whatToDo: '服药后至少 6~8 小时内不要驾驶汽车/电动车或高空作业，必要时改乘公共交通。',
        clinicalReference: '安全驾驶防「药驾」临床提示',
      });
    }
  }

  // 3d. Pregnancy / Lactation lifestyle factor
  if (factorSet.has('pregnancy')) {
    const pregDrugs = drugs.filter((d) => d.tags.includes('pregnancy_caution'));
    if (pregDrugs.length > 0) {
      pushFinding({
        id: 'factor-pregnancy-caution',
        severity: 'red',
        category: 'drug_lifestyle',
        title: '孕期 / 哺乳期高危禁用警示',
        involvedDrugIds: pregDrugs.map((d) => d.id),
        involvedLabels: [...pregDrugs.map((d) => d.brandName), '孕期/哺乳期'],
        whyDangerous:
          '所选药品包含妊娠期禁忌或高危成分（如金刚烷胺、沙坦类、他汀类、华法林、左氧氟沙星、雄黄或孕晚期布洛芬），存在明确胎儿发育风险。',
        whatToDo: '孕期及哺乳期切勿自行服药！请立即暂停并由产科医师/临床药师开具妊娠安全分级替代药物。',
        clinicalReference: '妊娠期和哺乳期安全用药指导原则',
      });
    }
  }

  // Sort findings: RED first, duplicate ingredients first within same severity
  findings.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'red' ? -1 : 1;
    if (a.category === 'duplicate_ingredient' && b.category !== 'duplicate_ingredient') {
      return -1;
    }
    if (b.category === 'duplicate_ingredient' && a.category !== 'duplicate_ingredient') {
      return 1;
    }
    return 0;
  });

  // Collect concise practical dosing tips (including special administration tricks like no-crush, first bite)
  const dosingTips = drugs.map((d) => ({
    drugId: d.id,
    drugName: d.brandName,
    tip: d.timingGuidance,
  }));

  const redCount = findings.filter((f) => f.severity === 'red').length;
  const amberCount = findings.filter((f) => f.severity === 'amber').length;

  let overallLevel: RiskLevel = 'green';
  let summaryTitle = '暂未发现已知严重药物冲突';
  let summarySubtitle = `已核查 ${drugs.length} 种药品的有效成分与临床相互作用规则，请按下方服药时机规范服用。`;

  if (redCount > 0) {
    overallLevel = 'red';
    summaryTitle = `发现 ${redCount} 项高危用药冲突（建议立即停用/核对）`;
    summarySubtitle =
      amberCount > 0
        ? `同时存在 ${amberCount} 项谨慎联用或饮食间隔提醒，请逐条展开查看处理建议。`
        : '存在明确重复成分伤肝或高危药物/酒精相互作用，请先不要同时服用！';
  } else if (amberCount > 0) {
    overallLevel = 'amber';
    summaryTitle = `发现 ${amberCount} 项用药注意事项 / 饮食间隔提醒`;
    summarySubtitle = '未触发致命级禁忌，但需注意错峰服药时间或避开西柚等特定饮食。';
  }

  return {
    overallLevel,
    summaryTitle,
    summarySubtitle,
    findings,
    overlaps,
    dosingTips,
    disclaimer: MEDICAL_DISCLAIMER,
  };
}
