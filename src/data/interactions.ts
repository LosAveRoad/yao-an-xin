export const MEDICAL_DISCLAIMER =
  '本工具基于公开临床药学资料提供家庭用药风险初筛参考，不替代执业医师或药师的面对面诊断与处方调整。如已误服高危组合或出现胸闷、皮疹、黑便、头晕等不适，请立即停药并就医。';

export interface DuplicateIngredientRule {
  canonicalKey: string;
  displayName: string;
  severity: 'red' | 'amber';
  dailyMaxMg?: number;
  whyDangerous: string;
  whatToDo: string;
  clinicalReference: string;
}

export const DUPLICATE_INGREDIENT_RULES: Record<string, DuplicateIngredientRule> = {
  acetaminophen: {
    canonicalKey: 'acetaminophen',
    displayName: '对乙酰氨基酚（扑热息痛）',
    severity: 'red',
    dailyMaxMg: 2000,
    whyDangerous:
      '多种复方感冒药（如999感冒灵、泰诺、感康、白加黑）和单方退烧药都隐藏着同一成分「对乙酰氨基酚」。叠吃极易突破成人每日 2000mg 安全上限，引发急性药物性肝损伤甚至肝衰竭！',
    whatToDo:
      '立即只保留「1种」含对乙酰氨基酚的药物，停用其余同类感冒/退烧药；查看药盒背面成分表，确保24小时总摄入量不超过 2000mg（肝病/瘦弱老人需更低）。',
    clinicalReference: '《中国药典》临床用药须知 · 对乙酰氨基酚肝毒性警示',
  },
  amantadine: {
    canonicalKey: 'amantadine',
    displayName: '盐酸金刚烷胺',
    severity: 'red',
    whyDangerous:
      '感康、快克等复方氨酚烷胺制剂成分高度重叠，叠加服用会导致金刚烷胺过量，引起头晕、失眠、幻觉及肾脏排泄负担加重（老年人尤甚）。',
    whatToDo: '同类复方感冒药只能任选一种服用，切勿换着牌子叠吃。',
    clinicalReference: '复方氨酚烷胺制剂说明书 · 重复用药警示',
  },
  pseudoephedrine: {
    canonicalKey: 'pseudoephedrine',
    displayName: '盐酸伪麻黄碱',
    severity: 'red',
    whyDangerous:
      '重复摄入血管收缩剂「伪麻黄碱」会引起血压骤升、心悸手抖、失眠甚至诱发心脑血管意外，高血压老人风险极高。',
    whatToDo: '立即停用多余的含伪麻黄碱感冒药；高血压患者感冒鼻塞可咨询药师改用生理盐水洗鼻。',
    clinicalReference: '含伪麻黄碱复方感冒药临床安全共识',
  },
  chlorpheniramine: {
    canonicalKey: 'chlorpheniramine',
    displayName: '马来酸氯苯那敏（扑尔敏）',
    severity: 'amber',
    whyDangerous:
      '重复叠加一代抗过敏成分会显著放大嗜睡、头晕、注意力涣散、口干和排尿困难（前列腺增生老人易尿潴留），大幅增加跌倒和交通事故风险。',
    whatToDo: '不要同时服用多种含「氯苯那敏/扑尔敏」的感冒药；服药期间严禁驾车及高空作业。',
    clinicalReference: '抗组胺药中枢镇静叠加注意事项',
  },
};

export interface PairTagRule {
  id: string;
  tagA: string;
  tagB: string;
  /** If true, requires two distinct drugs having the same tag (tagA === tagB) */
  sameTagDuplicate?: boolean;
  /** Optional explicit drugId match constraints */
  requireDrugIdA?: string;
  requireDrugIdB?: string;
  severity: 'red' | 'amber';
  category: 'drug_drug' | 'timing_spacing';
  title: string;
  whyDangerous: string;
  whatToDo: string;
  clinicalReference: string;
}

export const PAIR_INTERACTION_RULES: PairTagRule[] = [
  // ============== RED RULES ==============
  {
    id: 'disulfiram-drug-alcohol',
    tagA: 'disulfiram_risk',
    tagB: 'contains_alcohol',
    severity: 'red',
    category: 'drug_drug',
    title: '致命风险：头孢/甲硝唑 × 含酒精药物（双硫仑样反应）',
    whyDangerous:
      '藿香正气水辅料含 40%~50% 高浓度乙醇（酒精），与头孢类或甲硝唑相遇会阻断乙醛代谢，短时间内引发面部潮红、剧烈胸闷、呼吸困难、血压骤降甚至过敏性休克！',
    whatToDo:
      '绝对禁止同服！服用头孢或甲硝唑期间及停药后至少 7 天内禁止沾染任何含酒精药物或饮品。如需解暑化湿，请改选「无酒精配方的藿香正气软胶囊或口服液」。',
    clinicalReference: '国家药监局双硫仑样反应重点警示',
  },
  {
    id: 'nitrate-pde5-fatal',
    tagA: 'nitrate',
    tagB: 'pde5_inhibitor',
    severity: 'red',
    category: 'drug_drug',
    title: '绝对禁忌：硝酸甘油 × 西地那非（致命性休克低血压）',
    whyDangerous:
      '两者强力协同扩张全身血管（叠加一氧化氮-cGMP通路），可导致血压断崖式暴跌、心脑灌注骤停及心源性休克，临床明令绝对禁止联用！',
    whatToDo:
      '严禁同时或在 24~48 小时内先后使用！若心脏病发作时已服用西地那非，务必第一时间告知急救医生，切勿擅自含服硝酸甘油。',
    clinicalReference: '心血管病合理用药指南 · 硝酸酯类绝对禁忌',
  },
  {
    id: 'clopidogrel-omeprazole',
    tagA: 'cyp2c19_prodrug',
    tagB: 'ppi_cyp2c19',
    severity: 'red',
    category: 'drug_drug',
    title: '支架血栓高危：波立维（氯吡格雷）× 奥美拉唑',
    whyDangerous:
      '氯吡格雷需要在肝脏经 CYP2C19 酶激活才能抗血栓；奥美拉唑会强力抑制该酶，使氯吡格雷药效大幅失效，显著升高心梗复发及心脏支架内血栓风险！',
    whatToDo:
      '请勿自行搭配奥美拉唑护胃！建议及时联系心内科医生，通常可更换为对 CYP2C19 影响极小的「泮托拉唑」或「雷贝拉唑」。',
    clinicalReference: 'FDA / 国家药监局氯吡格雷与奥美拉唑黑框警示',
  },
  {
    id: 'aspirin-ibuprofen',
    tagA: 'antiplatelet',
    tagB: 'nsaid',
    requireDrugIdA: 'aspirin',
    requireDrugIdB: 'ibuprofen',
    severity: 'red',
    category: 'drug_drug',
    title: '护心失效 + 胃出血翻倍：阿司匹林 × 布洛芬',
    whyDangerous:
      '布洛芬会抢先占据血小板上的结合位点，阻断小剂量阿司匹林的护心抗栓作用；同时两类非甾体药物叠加强烈损伤胃黏膜，诱发胃溃疡与消化道出血。',
    whatToDo:
      '长期服用阿司匹林预防心脑血管病者，发烧或疼痛优先咨询医生选用对乙酰氨基酚（注意不超量），避免常规联用布洛芬。',
    clinicalReference: '抗血小板治疗与 NSAID 联用临床安全提示',
  },
  {
    id: 'warfarin-nsaid-bleed',
    tagA: 'anticoagulant',
    tagB: 'nsaid',
    severity: 'red',
    category: 'drug_drug',
    title: '严重内出血高危：华法林 × 阿司匹林/布洛芬',
    whyDangerous:
      '华法林抗凝作用极强，叠加阿司匹林或布洛芬会同时削弱凝血功能并破坏胃黏膜屏障，消化道大出血及颅内出血风险成倍飙升。',
    whatToDo:
      '除非专科医生严密监测 INR 明确处方，否则严禁自行联用！若出现黑便、血尿、刷牙流血不止或皮肤大片瘀斑，立即就医。',
    clinicalReference: '华法林抗凝治疗中国专家共识',
  },
  {
    id: 'warfarin-antiplatelet-bleed',
    tagA: 'anticoagulant',
    tagB: 'antiplatelet',
    severity: 'red',
    category: 'drug_drug',
    title: '高危出血组合：华法林 × 抗血小板药物',
    whyDangerous:
      '抗凝药与抗血小板药双重叠加会显著延长凝血时间，无严密专科随访时发生严重出血事件风险极高。',
    whatToDo:
      '切勿自行加药或调整剂量，务必由心内科医生评估出血与血栓平衡，并加密监测 INR 指标。',
    clinicalReference: '华法林抗凝治疗中国专家共识',
  },
  {
    id: 'warfarin-tcm-bleed',
    tagA: 'anticoagulant',
    tagB: 'blood_activating_tcm',
    severity: 'red',
    category: 'drug_drug',
    title: '高危出血预警：华法林 × 活血化瘀中成药（复方丹参等）',
    whyDangerous:
      '丹参、三七等活血成分可抑制华法林代谢并叠加抗血小板效应，临床上屡见老人擅自加服丹参滴丸后导致 INR 失控及严重消化道出血的案例。',
    whatToDo:
      '服用华法林期间请勿自行添服活血化瘀类中成药或保健品；如已服用请及时向抗凝门诊报备并复查凝血功能。',
    clinicalReference: '中西药联用不良反应监测警示 · 华法林 × 丹参',
  },
  {
    id: 'warfarin-antibiotic-bleed',
    tagA: 'anticoagulant',
    tagB: 'warfarin_potentiate',
    severity: 'red',
    category: 'drug_drug',
    title: '凝血异常高危：华法林 × 抗菌消炎药（头孢/甲硝唑/阿莫西林）',
    whyDangerous:
      '甲硝唑强力抑制华法林代谢，头孢/阿莫西林则减少肠道维生素K合成，两者均可使华法林抗凝效果骤然放大，引发自发性出血。',
    whatToDo:
      '开具消炎药时务必主动告知医生「我正在吃华法林」，由医生选择影响更小的方案并在用药后 3~5 天复查 INR。',
    clinicalReference: '华法林抗凝药物相互作用指南',
  },
  {
    id: 'acetaminophen-alcohol-drug',
    tagA: 'alcohol_liver_risk',
    tagB: 'contains_alcohol',
    severity: 'red',
    category: 'drug_drug',
    title: '重度伤肝风险：含对乙酰氨基酚感冒药 × 含酒精藿香正气水',
    whyDangerous:
      '藿香正气水含 40%~50% 酒精，会诱导肝脏 CYP2E1 酶把对乙酰氨基酚大量转化为有毒代谢物 NAPQI，急剧增加急性肝细胞坏死风险。',
    whatToDo:
      '切勿同服！如需缓解胃肠型感冒不适，请选择不含酒精的「藿香正气软胶囊/口服液」，并与感冒药确认无成分冲突。',
    clinicalReference: '对乙酰氨基酚与乙醇肝毒性协同机制',
  },
  {
    id: 'antidiabetic-alcohol-drug',
    tagA: 'lactic_acidosis_alcohol',
    tagB: 'contains_alcohol',
    severity: 'red',
    category: 'drug_drug',
    title: '代谢危象风险：降糖药 × 含酒精藿香正气水',
    whyDangerous:
      '藿香正气水含高浓度乙醇，与二甲双胍联用会升高乳酸酸中毒风险，与格列美脲联用易诱发隐匿性严重低血糖昏迷。',
    whatToDo:
      '糖友请远离含酒精版藿香正气水，改用无酒精软胶囊/口服液，并留意监测餐前餐后血糖。',
    clinicalReference: '2型糖尿病合理用药规范 · 酒精禁忌',
  },
  {
    id: 'dual-qt-prolong',
    tagA: 'qt_prolong',
    tagB: 'qt_prolong',
    sameTagDuplicate: true,
    severity: 'red',
    category: 'drug_drug',
    title: '心脏心律失常高危：双药叠加延长 QT 间期',
    whyDangerous:
      '阿奇霉素、左氧氟沙星与吗丁啉（多潘立酮）均具延长心肌复极（QT间期）风险，两药叠加可能诱发致命性尖端扭转型室速，老年人及心脏病患者风险尤高！',
    whatToDo:
      '避免联用！正在吃阿奇霉素或左氧氟沙星期间如遇胃胀，请勿自行服吗丁啉，应由医生评估替代方案。',
    clinicalReference: '国家药监局多潘立酮心脏安全性修订公告',
  },
  {
    id: 'dual-cephalosporin',
    tagA: 'cephalosporin',
    tagB: 'cephalosporin',
    sameTagDuplicate: true,
    severity: 'red',
    category: 'drug_drug',
    title: '同类抗生素重复联用：叠加服用多种头孢菌素',
    whyDangerous:
      '同时服用两种头孢（如头孢呋辛 + 头孢克肟）不能提高疗效，反而成倍增加肝肾负担、肠道菌群严重失调及过敏/耐药风险。',
    whatToDo: '抗菌药严格遵循医生单药足疗程处方，立即核对并停止多余的同类头孢。',
    clinicalReference: '抗菌药物临床应用指导原则',
  },
  {
    id: 'dual-ccb',
    tagA: 'ccb',
    tagB: 'ccb',
    sameTagDuplicate: true,
    severity: 'red',
    category: 'drug_drug',
    title: '同类降压药重复叠加：地平类双药同服',
    whyDangerous:
      '同时服用氨氯地平与硝苯地平属于同机制降压药重复，极易引起严重低血压、头晕跌倒、心悸及显著下肢水肿。',
    whatToDo: '立刻核对家中药盒（警惕通用名不同但同属「地平」类），只按医嘱服用一种，切勿私自叠加。',
    clinicalReference: '中国高血压防治指南 · 联合用药原则',
  },

  // ============== AMBER RULES ==============
  {
    id: 'adsorbent-spacing',
    tagA: 'adsorbent_spacing',
    tagB: '*',
    severity: 'amber',
    category: 'timing_spacing',
    title: '必须错峰服药：蒙脱石散强力吸附其他药物（间隔 ≥ 2 小时）',
    whyDangerous:
      '蒙脱石散像「海绵」一样覆盖消化道并强力物理吸附同服的降压药、抗菌药、退烧药等，若一起吞下会导致其他救命药直接被吸走失效！',
    whatToDo:
      '蒙脱石散必须与您当前药单中的其他所有药物「至少间隔 2 小时」服用（建议优先先服治疗药物，2小时后再冲服蒙脱石散，或反之）。',
    clinicalReference: '蒙脱石散说明书 · 药物相互作用',
  },
  {
    id: 'chelation-fluoroquinolone',
    tagA: 'chelation_sensitive',
    tagB: 'polyvalent_cation',
    severity: 'amber',
    category: 'timing_spacing',
    title: '金属离子螯合：左氧氟沙星 × 钙片 / 铝碳酸镁（间隔 2~4 小时）',
    whyDangerous:
      '钙、铝、镁等多价金属离子会与左氧氟沙星在胃肠道结合成不溶复合物，使其吸收率骤降 50% 以上，导致消炎治疗失败。',
    whatToDo:
      '先服左氧氟沙星 2 小时后再服钙片或达喜（铝碳酸镁）；若先吃了钙片/达喜，则需隔开 4 小时再服左氧氟沙星。',
    clinicalReference: '喹诺酮类抗菌药药代动力学相互作用',
  },
  {
    id: 'antacid-general-spacing',
    tagA: 'antacid_spacing',
    tagB: 'macrolide',
    severity: 'amber',
    category: 'timing_spacing',
    title: '降低吸收效率：铝碳酸镁（达喜）× 阿奇霉素需间隔 2 小时',
    whyDangerous:
      '含铝镁抗酸剂会改变胃内酸度并降低阿奇霉素峰浓度，影响抗感染疗效。',
    whatToDo: '请将铝碳酸镁咀嚼片与阿奇霉素错开至少 2 小时服用。',
    clinicalReference: '阿奇霉素说明书 · 抗酸剂相互作用',
  },
  {
    id: 'antihypertensive-vasoconstrictor',
    tagA: 'antihypertensive',
    tagB: 'vasoconstrictor_bp_rise',
    severity: 'amber',
    category: 'drug_drug',
    title: '警惕血压升高：降压药 × 含伪麻黄碱/麻黄感冒药',
    whyDangerous:
      '泰诺、白加黑含「伪麻黄碱」，连花清瘟含「炙麻黄」，均会收缩外周血管并加快心率，可能直接抵消降压药效果，导致老人血压突然飙升或心慌。',
    whatToDo:
      '高血压患者感冒尽量避开含「麻」字的感冒药，并加强每日早晚血压监测；若收缩压明显升高请及时联系医生调整感冒用药。',
    clinicalReference: '高血压患者感冒用药临床风险提示',
  },
  {
    id: 'arb-nsaid-kidney',
    tagA: 'arb_acei',
    tagB: 'kidney_nsaid_risk',
    severity: 'amber',
    category: 'drug_drug',
    title: '降压减弱 + 护肾警惕：沙坦类降压药 × 布洛芬',
    whyDangerous:
      '布洛芬抑制肾脏前列腺素合成，与氯沙坦联用一方面会削弱降压效果，另一方面在高龄、脱水或肾功能偏弱老人中会显著增加急性肾损伤风险。',
    whatToDo:
      '短期低剂量退烧止痛优先咨询医师选用对乙酰氨基酚；如必须用布洛芬，务必充足饮水并避免连续多日使用。',
    clinicalReference: 'KDIGO / 高血压合并用药肾脏保护提示',
  },
  {
    id: 'antiplatelet-tcm-bleed',
    tagA: 'antiplatelet',
    tagB: 'blood_activating_tcm',
    severity: 'amber',
    category: 'drug_drug',
    title: '出血倾向叠加：阿司匹林/氯吡格雷 × 复方丹参滴丸',
    whyDangerous:
      '抗血小板西药叠加活血化瘀中成药可能增加胃黏膜出血、刷牙出血或皮下瘀斑风险，高龄或有胃溃疡病史老人尤其需要注意。',
    whatToDo:
      '请先向心内科医生确认是否需要联用，切勿自行加服保健型活血中成药；用药期间留意大便是否发黑。',
    clinicalReference: '心脑血管中西医结合用药安全监测',
  },
  {
    id: 'dual-antiplatelet-dapt',
    tagA: 'antiplatelet',
    tagB: 'antiplatelet',
    sameTagDuplicate: true,
    severity: 'amber',
    category: 'drug_drug',
    title: '双联抗血小板方案提醒（阿司匹林 + 氯吡格雷）',
    whyDangerous:
      '该组合常见于心脏支架术后或急性冠脉综合征医嘱，属专科规范双抗治疗，但消化道出血风险明显高于单药。',
    whatToDo:
      '如系医生明确处方请按时服用切勿擅停；务必严禁私自叠加布洛芬，如胃部不适可咨询医生配用泮托拉唑护胃，出现黑便立刻就医。',
    clinicalReference: '冠心病双联抗血小板治疗中国专家共识',
  },
  {
    id: 'acetaminophen-ibuprofen-overlap',
    tagA: 'acetaminophen',
    tagB: 'nsaid',
    requireDrugIdB: 'ibuprofen',
    severity: 'amber',
    category: 'drug_drug',
    title: '退烧药叠加提醒：含对乙酰氨基酚药物 × 布洛芬',
    whyDangerous:
      '两者虽不同类但均为解热镇痛药，同时吞服并不能更安全，反而增加肝肾代谢负担、胃部刺激及出汗过多致虚脱风险。',
    whatToDo:
      '常规发烧或疼痛只需选用其中「1种」足量规范使用即可；切勿未遵医嘱同时服用两种退烧药。',
    clinicalReference: '成人发热对症用药安全指南',
  },
  {
    id: 'dual-antihistamine',
    tagA: 'sedating_antihistamine',
    tagB: 'antihistamine_gen2',
    severity: 'amber',
    category: 'drug_drug',
    title: '抗过敏药重复：感冒药含氯苯那敏 × 开瑞坦（氯雷他定）',
    whyDangerous:
      '999感冒灵、泰诺、感康、白加黑已含抗组胺成分，与开瑞坦叠加属于重复抗过敏，加重嗜睡、口干和反应迟钝。',
    whatToDo: '感冒期间如吃复方感冒药，通常可暂缓叠加氯雷他定，具体可咨询药师。',
    clinicalReference: '抗组胺药合理联用规范',
  },
  {
    id: 'statin-macrolide',
    tagA: 'statin',
    tagB: 'macrolide',
    severity: 'amber',
    category: 'drug_drug',
    title: '谨慎联用：阿托伐他汀 × 阿奇霉素（监测肌痛）',
    whyDangerous:
      '大环内酯类抗菌药与他汀联用可能轻中度升高他汀暴露风险，极少数老人会出现肌痛、乏力等横纹肌溶解早期信号。',
    whatToDo:
      '短期3天阿奇霉素疗程通常可在医生评估下联用，但若期间感到小腿/全身莫名肌肉酸痛或茶色尿，请立即停药就医。',
    clinicalReference: '他汀类药物安全性管理专家共识',
  },
  {
    id: 'ephedra-pseudoephedrine-overlap',
    tagA: 'ephedra_hypertension',
    tagB: 'vasoconstrictor_bp_rise',
    severity: 'amber',
    category: 'drug_drug',
    title: '中枢兴奋与升压叠加：连花清瘟（炙麻黄）× 含伪麻黄碱感冒药',
    whyDangerous:
      '炙麻黄含天然麻黄碱，与泰诺/白加黑中的伪麻黄碱药理同源，叠吃容易引发心慌、手抖、失眠和血压升高。',
    whatToDo: '连花清瘟不宜与泰诺、白加黑叠加服用，建议二选一并关注心率血压。',
    clinicalReference: '中西药复方感冒药成分重叠提示',
  },
  {
    id: 'warfarin-niuhuang',
    tagA: 'anticoagulant',
    tagB: 'arsenic_caution',
    severity: 'red',
    category: 'drug_drug',
    title: '高危警示：华法林 × 牛黄解毒片（抗凝波动与毒性风险）',
    whyDangerous:
      '牛黄解毒片含大黄与雄黄，既影响华法林肠道吸收与凝血稳定性，又具重金属蓄积风险，严禁与抗凝药随意搭配。',
    whatToDo: '立即停止牛黄解毒片，保持饮食清淡通便，按期复查凝血 INR。',
    clinicalReference: '含毒性药材中成药安全使用规范',
  },
];
