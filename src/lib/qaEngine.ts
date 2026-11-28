import { DRUGS, DRUG_MAP } from '../data/drugs';
import { MEDICAL_DISCLAIMER } from '../data/interactions';
import type {
  CustomLlmConfig,
  LifestyleFactorId,
  RiskLevel,
} from '../types/medication';
import { analyzeMedicationSafety } from './interactionEngine';

export interface QaAnswerPayload {
  content: string;
  verdict: RiskLevel;
  detectedDrugIds: string[];
  detectedFactors: LifestyleFactorId[];
  structuredSections: Array<{
    label: string;
    body: string;
    tone?: 'red' | 'amber' | 'green' | 'neutral';
  }>;
  sourceMode: 'local_clinical' | 'custom_llm_guarded';
}

interface AliasEntry {
  term: string;
  drugId: string;
}

const SORTED_ALIASES: AliasEntry[] = (() => {
  const entries: AliasEntry[] = [];
  for (const drug of DRUGS) {
    const terms = new Set<string>([
      drug.brandName,
      drug.genericName,
      drug.brandName.split('（')[0],
      ...drug.aliases,
    ]);
    for (const raw of terms) {
      const cleaned = raw.trim().toLowerCase();
      // Skip overly broad category nouns from individual alias matching; we handle class queries separately
      if (
        cleaned.length >= 2 &&
        !['降压药', '降糖药', '护胃药', '止泻药', '过敏药', '抗过敏药', '退烧止痛', '降脂药', '抗凝药', '去火药'].includes(
          cleaned,
        )
      ) {
        entries.push({ term: cleaned, drugId: drug.id });
      }
    }
  }
  return entries.sort((a, b) => b.term.length - a.term.length);
})();

export function extractEntitiesFromQuestion(question: string): {
  drugIds: string[];
  factors: LifestyleFactorId[];
} {
  let remaining = question.toLowerCase();
  const drugIds: string[] = [];

  for (const entry of SORTED_ALIASES) {
    if (remaining.includes(entry.term)) {
      if (!drugIds.includes(entry.drugId)) {
        drugIds.push(entry.drugId);
      }
      // Blank out matched substring so shorter substrings don't double-match
      remaining = remaining.split(entry.term).join(' ');
    }
  }

  const factors: LifestyleFactorId[] = [];
  const lower = question.toLowerCase();
  if (/(喝酒|饮酒|酒精|白酒|啤酒|红酒|料酒|酒心|醪糟)/.test(lower)) {
    // Only add alcohol factor if not solely referring to "无酒精"
    if (!/(无酒精|不含酒精)/.test(lower)) {
      factors.push('alcohol');
    }
  }
  if (/(西柚|葡萄柚|柚子|杨枝甘露)/.test(lower)) {
    factors.push('grapefruit');
  }
  if (/(开车|驾车|驾驶|骑车|高空作业)/.test(lower)) {
    factors.push('driving');
  }
  if (/(怀孕|孕妇|孕期|备孕|哺乳|喂奶)/.test(lower)) {
    factors.push('pregnancy');
  }

  return { drugIds, factors };
}

export function answerMedicationQuestion(question: string): QaAnswerPayload {
  const trimmed = question.trim();
  const lower = trimmed.toLowerCase();
  const { drugIds, factors } = extractEntitiesFromQuestion(trimmed);

  // Case 1: Two or more drugs detected, OR 1+ drugs + lifestyle factor -> Run deterministic clinical engine!
  if (drugIds.length >= 2 || (drugIds.length >= 1 && factors.length >= 1)) {
    const analysis = analyzeMedicationSafety(drugIds, factors);
    const drugNames = drugIds.map((id) => DRUG_MAP[id].brandName).join(' + ');
    const factorNames = factors
      .map((f) =>
        f === 'alcohol'
          ? '饮酒/含酒精'
          : f === 'grapefruit'
            ? '西柚/葡萄柚'
            : f === 'driving'
              ? '开车/驾驶'
              : '孕期/哺乳期',
      )
      .join(' + ');

    const targetTitle = factorNames ? `${drugNames} × ${factorNames}` : drugNames;

    if (analysis.findings.length > 0) {
      const top = analysis.findings[0];
      const lead =
        analysis.overallLevel === 'red'
          ? `结论：不建议 / 禁止联用（高危预警）。已核查「${targetTitle}」，首要风险为「${top.title}」，共检出 ${analysis.findings.length} 项安全警示。`
          : `结论：需谨慎注意或错峰服用。已核查「${targetTitle}」，重点提示「${top.title}」，共检出 ${analysis.findings.length} 项临床注意事项。`;

      const sections = analysis.findings.slice(0, 3).map((f) => ({
        label: `${f.severity === 'red' ? '高危警示' : '注意事项'} · ${f.title}`,
        body: `【原因】${f.whyDangerous}\n【建议】${f.whatToDo}`,
        tone: f.severity as 'red' | 'amber',
      }));

      return {
        content: lead,
        verdict: analysis.overallLevel,
        detectedDrugIds: drugIds,
        detectedFactors: factors,
        structuredSections: sections,
        sourceMode: 'local_clinical',
      };
    }

    return {
      content: `结论：暂未发现「${targetTitle}」之间存在已知严重药物冲突，但仍请按标准剂量与服药时机遵医嘱使用。`,
      verdict: 'green',
      detectedDrugIds: drugIds,
      detectedFactors: factors,
      structuredSections: [
        {
          label: '服药时机要点',
          body: analysis.dosingTips.map((t) => `• ${t.drugName}：${t.tip}`).join('\n'),
          tone: 'green',
        },
      ],
      sourceMode: 'local_clinical',
    };
  }

  // Case 2: Class-level dietary / taboo queries (e.g. "吃降压药忌口什么？")
  if (/(降压药|高血压)/.test(lower) && /(忌口|饮食|不能吃|注意|禁忌|什么)/.test(lower)) {
    return {
      content: '服用降压药期间，最关键要避开「4类隐形雷区」，尤其是老人日常饮食和感冒混吃：',
      verdict: 'amber',
      detectedDrugIds: ['amlodipine', 'nifedipine', 'losartan'],
      detectedFactors: ['grapefruit'],
      structuredSections: [
        {
          label: '1. 地平类（氨氯地平、硝苯地平）严禁吃西柚',
          body: '西柚（葡萄柚、西柚汁及杨枝甘露）会抑制药物代谢，导致血药浓度暴升，诱发剧烈低血压头晕跌倒。',
          tone: 'red',
        },
        {
          label: '2. 沙坦/普利类（氯沙坦等）慎用高钾低钠盐',
          body: '长期大量吃含钾代盐或补钾剂易引发高钾血症（心律失常）；发烧疼痛慎与布洛芬同服以防伤肾。',
          tone: 'amber',
        },
        {
          label: '3. 感冒别乱吃含「麻黄/伪麻黄碱」的感冒药',
          body: '泰诺、白加黑、连花清瘟中的收缩血管成分可致血压反跳升高，感冒购药时请主动告知药师有高血压。',
          tone: 'amber',
        },
        {
          label: '4. 控释片绝对不能掰开 + 戒烟限酒限盐',
          body: '如拜新同（硝苯地平控释片）必须整片吞服；每日食盐建议 < 5g，切勿血压正常就擅自停药。',
          tone: 'neutral',
        },
      ],
      sourceMode: 'local_clinical',
    };
  }

  if (/(降糖药|糖尿病|血糖)/.test(lower) && /(忌口|饮食|不能吃|注意|喝酒|低血糖)/.test(lower)) {
    return {
      content: '服用降糖药最核心的风险是「严禁饮酒」与「吃药时机错位导致失效或低血糖」：',
      verdict: 'amber',
      detectedDrugIds: ['metformin', 'glimepiride', 'acarbose'],
      detectedFactors: ['alcohol'],
      structuredSections: [
        {
          label: '1. 严禁饮酒及含酒精中成药（如藿香正气水）',
          body: '二甲双胍遇酒可诱发乳酸酸中毒；格列美脲遇酒易发生隐匿性夜间重度低血糖昏迷。',
          tone: 'red',
        },
        {
          label: '2. 认准每种降糖药的「黄金服药时间」',
          body: '• 二甲双胍：随餐或饭后立刻吃（护胃）\n• 格列美脲：早饭前即刻吃，吃了必须按时吃饭\n• 阿卡波糖（拜唐苹）：随第一口主食嚼碎吃（饭后才吃基本无效）',
          tone: 'amber',
        },
        {
          label: '3. 随身常备急救糖',
          body: '若吃阿卡波糖期间出现低血糖（心慌手抖出冷汗），务必直接喝葡萄糖水/吃葡萄糖片，普通白糖吸收太慢。',
          tone: 'neutral',
        },
      ],
      sourceMode: 'local_clinical',
    };
  }

  // Case 3: Single specific drug detected -> Detailed safety profile & taboos
  if (drugIds.length === 1) {
    const drug = DRUG_MAP[drugIds[0]];
    const singleAnalysis = analyzeMedicationSafety([drug.id], factors);
    const ingredientsText = drug.activeIngredients
      .map((i) => `${i.name}${i.doseMg ? `(${i.doseMg}mg)` : ''} — ${i.role}`)
      .join('\n• ');

    const sections: QaAnswerPayload['structuredSections'] = [
      {
        label: '核心有效成分（防重复用药必看）',
        body: `• ${ingredientsText}`,
        tone: 'neutral',
      },
      {
        label: '怎么吃最规范',
        body: `常规用量：${drug.standardDosage}\n服药时机：${drug.timingGuidance}`,
        tone: 'green',
      },
      {
        label: '忌口与高危避坑',
        body: [...drug.foodContraindications, ...drug.keyWarnings]
          .map((w) => `• ${w}`)
          .join('\n'),
        tone: singleAnalysis.overallLevel === 'green' ? 'amber' : singleAnalysis.overallLevel,
      },
    ];

    return {
      content: `为您查到「${drug.brandName}」的家庭用药安全档案。一句话给长辈划重点：${drug.elderlyTip}`,
      verdict: singleAnalysis.overallLevel === 'red' ? 'red' : 'amber',
      detectedDrugIds: [drug.id],
      detectedFactors: factors,
      structuredSections: sections,
      sourceMode: 'local_clinical',
    };
  }

  // Case 4: General household medication safety intents
  if (/(漏服|忘吃|忘了吃|补服|双倍)/.test(lower)) {
    return {
      content: '老人偶尔忘吃一次药非常常见，牢记最关键的一条铁律：「绝大多数药绝对不要下次吃双倍剂量！」',
      verdict: 'amber',
      detectedDrugIds: [],
      detectedFactors: [],
      structuredSections: [
        {
          label: '通用「过半不补」口诀',
          body: '• 如果发现漏服时，距离下次服药时间还「超过一半间隔」（比如早上8点忘吃，中午12点想起来）：立即补服常规1次剂量。\n• 如果已经快到下次吃药时间（距离不足一半间隔）：直接跳过本次，下次按正常1倍剂量吃即可。',
          tone: 'green',
        },
        {
          label: '2类特殊药物提醒',
          body: '• 阿卡波糖（拜唐苹）：吃完饭才想起来漏服，不必再补吃。\n• 格列美脲等促泌剂：若未吃饭千万别补吃，防低血糖。',
          tone: 'amber',
        },
      ],
      sourceMode: 'local_clinical',
    };
  }

  if (/(过期|失效|回收|发霉|变色)/.test(lower)) {
    return {
      content: '已过期、受潮粘连或变色的药品严禁继续服用，不仅药效下降耽误病情，部分成分还会降解产生毒性。',
      verdict: 'red',
      detectedDrugIds: [],
      detectedFactors: [],
      structuredSections: [
        {
          label: '特别警惕「未到印刷效期但开封已失效」的药',
          body: '• 硝酸甘油急救片：开封反复接触空气后一般 3~6 个月即失效，冠心病老人务必定期换新。\n• 眼药水/口服液：开封后通常超过 4 周即不宜再用。',
          tone: 'red',
        },
        {
          label: '家庭安全处理步骤',
          body: '拆掉外包装盒防止不法回收，将药片捣碎或连同铝塑板装袋投入「有害垃圾」桶，或送到附近药店/社区的过期药品回收箱。可在「家庭药箱」标签页一键导出清理清单。',
          tone: 'neutral',
        },
      ],
      sourceMode: 'local_clinical',
    };
  }

  if (/(发烧|退烧|感冒药)/.test(lower)) {
    return {
      content: '家庭发烧退烧最容易踩的坑是「同时混吃多种感冒药导致对乙酰氨基酚超量伤肝」。',
      verdict: 'amber',
      detectedDrugIds: ['999-ganmaoling', 'tylenol', 'ibuprofen'],
      detectedFactors: [],
      structuredSections: [
        {
          label: '家庭安全退烧 3 原则',
          body: '1. 单一优先：高烧优选单方「对乙酰氨基酚」或「布洛芬」二选一，不要再叠加999感冒灵/泰诺/感康。\n2. 护心老人避坑：长期吃阿司匹林或沙坦类降压药的老人，优先向医生咨询对乙酰氨基酚而非布洛芬。\n3. 严守上限：成人对乙酰氨基酚 24 小时总计不超过 2000mg，服药期间滴酒不沾。',
          tone: 'amber',
        },
      ],
      sourceMode: 'local_clinical',
    };
  }

  // Fallback helpful guide
  return {
    content:
      '我可以帮您秒查 38 种中国家庭常备药的冲突、重复成分与忌口！您可以直接像聊天一样问我具体药名或组合。',
    verdict: 'green',
    detectedDrugIds: [],
    detectedFactors: [],
    structuredSections: [
      {
        label: '试试这样问我',
        body: '• 「吃头孢能喝藿香正气水吗？」\n• 「999感冒灵和泰诺能一起吃吗？」\n• 「波立维和奥美拉唑能同服吗？」\n• 「吃降压药忌口什么？」\n• 「蒙脱石散要隔多久吃？」',
        tone: 'neutral',
      },
      {
        label: '循证安全声明',
        body: MEDICAL_DISCLAIMER,
        tone: 'neutral',
      },
    ],
    sourceMode: 'local_clinical',
  };
}

/**
 * Optional Custom LLM Hook (OpenAI / Qwen / DashScope compatible).
 * Always injects the deterministic local clinical analysis as a strict safety guardrail
 * so LLM hallucinations can never miss a fatal drug-drug interaction.
 */
export async function queryCustomLlmWithGuardrails(
  question: string,
  localAnswer: QaAnswerPayload,
  config: CustomLlmConfig,
): Promise<QaAnswerPayload> {
  if (!config.enabled || !config.apiKey.trim() || !config.baseUrl.trim()) {
    return localAnswer;
  }

  const endpoint = config.baseUrl.replace(/\/+$/, '') + '/chat/completions';
  const guardrailContext = [
    `[本地临床循证引擎初筛结论] 风险等级=${localAnswer.verdict.toUpperCase()}`,
    `主结论：${localAnswer.content}`,
    ...localAnswer.structuredSections.map((s) => `${s.label}：${s.body}`),
  ].join('\n');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: config.model.trim() || 'qwen-plus',
      temperature: 0.2,
      max_tokens: 450,
      messages: [
        {
          role: 'system',
          content:
            '你是「药安心」家庭用药安全药师助手。请用温暖、通俗易懂的中文（适合老人及家属阅读）回答用户用药咨询。严禁违背下方提供的本地临床循证初筛风险结论；若初筛为 RED 高危，必须在首句明确制止并给出清晰行动步骤。末尾保留简短遵医嘱提醒。',
        },
        {
          role: 'user',
          content: `用户问题：${question}\n\n必须严格遵守的临床安全核查上下文：\n${guardrailContext}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`模型接口返回状态码 ${response.status}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const replyText = data.choices?.[0]?.message?.content?.trim();
  if (!replyText) {
    throw new Error('模型返回内容为空');
  }

  return {
    ...localAnswer,
    content: replyText,
    sourceMode: 'custom_llm_guarded',
  };
}
