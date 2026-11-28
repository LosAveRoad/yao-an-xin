# 药安心 · 家庭用药安全与适老提醒助手

> **支付宝「智能体涌现奖」2026 首轮（「生活好帮手」个人赛道）参赛作品**  
> **在线体验地址（零 Key 即开即用）：** https://losaveroad.github.io/yao-an-xin/ · **开源仓库：** https://github.com/LosAveRoad/yao-an-xin  
> 10 秒看穿家庭药箱里的「隐形重复成分伤肝」与「致命药物/饮食冲突」，为父母提供大字版语音播报与一键分享提醒长图。

![药安心实机界面预览](docs/yao-an-xin-showcase.png)

---

## 一、为什么做「药安心」？（真痛点 · 反套壳）

在中国家庭「工作外 8 小时」的日常健康场景中，最普遍也最被低估的生命安全风险发生在父母的药箱里：
- **隐形重复成分伤肝**：同时吃 `999感冒灵` + `泰诺` / `感康`，以为是“中成药配西药好得快”，却不知两者都含 **对乙酰氨基酚**，极易突破每日 2000mg 上限导致急性肝损伤。
- **隐形酒精触发致命反应**：吃 `头孢呋辛` 或 `甲硝唑` 期间，顺手喝了一支含 40%~50% 乙醇的 `藿香正气水`，引发剧烈 **双硫仑样反应**。
- **慢病与常备药冲突**：心脏支架术后吃 `波立维（氯吡格雷）` 却自行搭配 `洛赛克（奥美拉唑）` 护胃导致抗栓失效；吃 `拜阿司匹灵` 却吃 `布洛芬` 退烧导致护心拮抗和胃出血；吃 `氨氯地平` 降压期间吃西柚/杨枝甘露诱发低血压跌倒。
- **老人看不清、记不住、易漏吃**：说明书字如蚂蚁，子女不在身边难以远程叮嘱。

「药安心」拒绝“套壳聊天框”：内置 **38 种中国家庭高频常备药临床成分库 + 确定性冲突检测引擎**，**零 API Key 门槛、100% 本地闭环可运行**，打开链接 10 秒即可完成从“风险排雷”到“爸妈提醒长图”的完整生活服务闭环。

---

## 二、系统架构与安全护栏设计

```mermaid
flowchart TD
    U["用户 / 父母 / 子女\n(支付宝阿宝 WebView · 移动端优先)"] --> T1["Tab 1 · 冲突雷达\n4套家庭场景 / 38药库 / 拍药盒模拟 / 饮食状态"]
    U --> T2["Tab 2 · 家庭药箱\n效期守护 / 余量步进 / 清理补货单导出"]
    U --> T3["Tab 3 · 适老关怀\n超高对比大字 / 语音播报 / Canvas 长图"]
    U --> T4["Tab 4 · 智能问药\n自然语言问药 / 可选大模型配置"]

    T1 --> ENG["确定性临床安全引擎\nsrc/lib/interactionEngine.ts"]
    T2 -->|效期内药品一键送检| ENG
    T4 -->|1. 优先强制安全初筛| ENG

    ENG --> KB1["38 种中国家庭常备药成分库\nsrc/data/drugs.ts"]
    ENG --> KB2["重复成分与临床相互作用规则库\nsrc/data/interactions.ts"]

    T3 --> SP["Web Speech API 中文语音播报\nsrc/lib/speech.ts"]
    T3 --> CV["HTML5 Canvas 2x 高清长图绘制\nsrc/lib/careCardCanvas.ts"]

    T4 --> QA["本地意图解析引擎\nsrc/lib/qaEngine.ts"]
    QA -->|可选增强 + 临床护栏注入| LLM["OpenAI / 通义千问 DashScope 兼容接口\n(未配置时 100% 离线平滑运行)"]
```

---

## 三、核心代码索引

| 模块 | 路径 | 核心能力 |
| --- | --- | --- |
| 家庭常备药临床库 | [`src/data/drugs.ts`](src/data/drugs.ts) | 收录 38 种中国家庭高频药品（6 大品类），含真实品牌/通用名、精准有效成分及毫克剂量、服药时机、饮食禁忌与适老口语提醒 |
| 临床相互作用规则 | [`src/data/interactions.ts`](src/data/interactions.ts) | 定义重复有效成分规则（对乙酰氨基酚/金刚烷胺/伪麻黄碱/氯苯那敏）及 25+ 项 RED/AMBER 真实临床配伍与间隔规则 |
| 确定性冲突检测引擎 | [`src/lib/interactionEngine.ts`](src/lib/interactionEngine.ts) | 实时核算重复有效成分叠加毫克数、药物×药物冲突、药物×饮食（饮酒/西柚/驾车/孕期）及蒙脱石散/左氧氟沙星错峰间隔 |
| 家庭药箱效期守护 | [`src/lib/cabinetUtils.ts`](src/lib/cabinetUtils.ts) | 已过期/30天临期/效期内自动分类、默认示范药箱初始化、一键生成家庭清理与补货清单 |
| Canvas 关怀长图生成 | [`src/lib/careCardCanvas.ts`](src/lib/careCardCanvas.ts) | 纯前端 HTML5 Canvas 2x Retina 绘制高清「给爸妈的每日安心吃药单」PNG 长图，自动汇总红字忌口警示 |
| 中文语音播报封装 | [`src/lib/speech.ts`](src/lib/speech.ts) | 基于 Web Speech API (`zh-CN`) 实现慢速清晰/标准语速切换、分段朗读与浏览器兼容兜底 |
| 智能问药与大模型护栏 | [`src/lib/qaEngine.ts`](src/lib/qaEngine.ts) | 本地最长别名实体抽取 + 多意图路由；支持可选接入通义千问/OpenAI，并以本地临床初筛结论作为硬性安全护栏注入 Prompt |
| 自动化单元测试 | [`src/__tests__/`](src/__tests__) | 覆盖 26 项核心临床冲突、重复成分剂量、效期判断与问药意图测试（Vitest 全部通过） |

---

## 四、本地运行、测试与静态部署

### 1. 安装与本地启动
```bash
npm install
npm run dev
```

### 2. 运行自动化测试（Vitest）
```bash
npm test
```

### 3. 构建生产静态包（支持 GitHub Pages / 支付宝 WebView 直接托管）
项目已在 [`vite.config.ts`](vite.config.ts) 中配置 `base: './'`，生成的 `dist/` 目录可直接发布至任意静态托管平台（GitHub Pages、Vercel、Cloudflare Pages、OSS）：
```bash
npm run build
npm run preview
```

---

## 五、医疗安全声明

本工具基于公开临床药学资料（《中国药典》临床用药须知、国家药监局安全警示及常见药物说明书）提供家庭用药风险初筛与日常服药提醒辅助，**不替代执业医师或临床药师的面对面诊断与处方调整**。如已误服高危组合或出现胸闷、皮疹、黑便、头晕等不适，请立即停药并就医。
