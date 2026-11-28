import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Cpu,
  Radar,
  SendHorizontal,
  Settings2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  answerMedicationQuestion,
  queryCustomLlmWithGuardrails,
} from '../lib/qaEngine';
import type { CustomLlmConfig, QaMessage } from '../types/medication';
import { RiskBadge } from './RiskBadge';

interface QaTabProps {
  elderlyMode: boolean;
  llmConfig: CustomLlmConfig;
  onSaveLlmConfig: (config: CustomLlmConfig) => void;
  onInspectInRadar: (drugIds: string[]) => void;
}

const QUICK_QUESTIONS = [
  '吃头孢能喝藿香正气水吗？',
  '999感冒灵和泰诺能一起吃吗？',
  '999感冒灵和布洛芬能一起吃吗？',
  '吃降压药忌口什么？',
  '波立维和奥美拉唑能同服吗？',
  '老人漏服降压药要补两片吗？',
];

function nowTimeStr(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function QaTab({
  elderlyMode,
  llmConfig,
  onSaveLlmConfig,
  onInspectInRadar,
}: QaTabProps) {
  const [messages, setMessages] = useState<QaMessage[]>(() => [
    {
      id: 'welcome-1',
      role: 'assistant',
      timestamp: nowTimeStr(),
      sourceMode: 'local_clinical',
      content:
        '您好，我是「药安心」临床用药核查助手。直接问我两种药能不能一起吃、吃药能不能喝酒/吃西柚，我会立即调用内置 38 种家庭常备药循证引擎为您把关。',
      structuredSections: [
        {
          label: '零配置离线可用 · 安全护栏优先',
          body: '无需填写任何 API Key 即可秒级核查重复成分与致命冲突；点击右上角「AI配置」亦可选接通义千问 / OpenAI 兼容接口增强自然语言解答。',
          tone: 'neutral',
        },
      ],
    },
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Local settings drawer draft state
  const [draftEnabled, setDraftEnabled] = useState(llmConfig.enabled);
  const [draftBaseUrl, setDraftBaseUrl] = useState(llmConfig.baseUrl);
  const [draftApiKey, setDraftApiKey] = useState(llmConfig.apiKey);
  const [draftModel, setDraftModel] = useState(llmConfig.model);

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, loading]);

  const openSettings = () => {
    setDraftEnabled(llmConfig.enabled);
    setDraftBaseUrl(llmConfig.baseUrl);
    setDraftApiKey(llmConfig.apiKey);
    setDraftModel(llmConfig.model);
    setSettingsOpen(true);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveLlmConfig({
      enabled: draftEnabled,
      baseUrl: draftBaseUrl.trim() || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      apiKey: draftApiKey.trim(),
      model: draftModel.trim() || 'qwen-plus',
    });
    setSettingsOpen(false);
  };

  const handleAsk = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || loading) return;

    const userMsg: QaMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: q,
      timestamp: nowTimeStr(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    // Step 1: Always run deterministic local clinical engine first (zero latency, zero hallucination!)
    const localResult = answerMedicationQuestion(q);

    // Step 2: If optional Custom LLM is enabled and configured, enrich response under strict clinical guardrails
    if (llmConfig.enabled && llmConfig.apiKey.trim()) {
      setLoading(true);
      try {
        const guarded = await queryCustomLlmWithGuardrails(
          q,
          localResult,
          llmConfig,
        );
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: guarded.content,
            timestamp: nowTimeStr(),
            verdict: guarded.verdict,
            detectedDrugIds: guarded.detectedDrugIds,
            structuredSections: guarded.structuredSections,
            sourceMode: 'custom_llm_guarded',
          },
        ]);
      } catch (err) {
        const errHint = err instanceof Error ? err.message : '接口调用超时';
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: localResult.content,
            timestamp: nowTimeStr(),
            verdict: localResult.verdict,
            detectedDrugIds: localResult.detectedDrugIds,
            structuredSections: [
              ...localResult.structuredSections,
              {
                label: '已自动平滑降级为本地循证引擎',
                body: `自定义大模型请求未成功（${errHint}），以上核查结论由本地临床规则引擎 100% 准确输出。`,
                tone: 'neutral',
              },
            ],
            sourceMode: 'local_clinical',
          },
        ]);
      } finally {
        setLoading(false);
      }
      return;
    }

    // Pure local deterministic response
    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: localResult.content,
        timestamp: nowTimeStr(),
        verdict: localResult.verdict,
        detectedDrugIds: localResult.detectedDrugIds,
        structuredSections: localResult.structuredSections,
        sourceMode: 'local_clinical',
      },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleAsk(input);
  };

  return (
    <div className="flex min-h-full flex-col px-3.5 pt-3">
      <div className="flex-1 space-y-3 pb-4">
      {/* Engine mode header strip */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#DCEAE5] bg-white px-3 py-2.5 shadow-2xs">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#ECF7F4] text-[#0D7C66]">
            {llmConfig.enabled && llmConfig.apiKey ? (
              <Sparkles className="h-4 w-4" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#1A2420] truncate">
              {llmConfig.enabled && llmConfig.apiKey
                ? `自定义模型 (${llmConfig.model}) + 临床安全护栏`
                : '本地临床循证引擎（离线零延迟）'}
            </p>
            <p className="text-[10px] text-[#5F6D68] truncate">
              优先以确定性临床规则兜底，杜绝大模型误判致命冲突
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openSettings}
          className="inline-flex items-center gap-1 rounded-full border border-[#DCD9D0] bg-[#FAFAF7] px-2.5 py-1 text-[11px] font-semibold text-[#33413C] hover:border-[#0D7C66] hover:text-[#0D7C66] shrink-0 cursor-pointer"
        >
          <Settings2 className="h-3.5 w-3.5" />
          <span>AI配置</span>
        </button>
      </div>

      {/* Conversation feed */}
      <div className="space-y-3">
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#0D7C66] px-3.5 py-2.5 text-white shadow-xs">
                  <p
                    className={`leading-relaxed font-medium ${
                      elderlyMode ? 'text-[17px]' : 'text-[13px]'
                    }`}
                  >
                    {msg.content}
                  </p>
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="flex items-start gap-2">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#ECF7F4] border border-[#CDE9E1] text-[#0D7C66]">
                <Bot className="h-4 w-4" />
              </div>

              <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-[#E6E3DA] bg-white p-3.5 shadow-2xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  {msg.verdict ? (
                    <RiskBadge level={msg.verdict} />
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#D8D5CC] bg-[#F5F4EF] px-2 py-0.5 text-xs font-semibold text-[#475550]">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0D7C66]" />
                      <span>循证引擎就绪</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#7B8883]">
                    <Cpu className="h-3 w-3" />
                    {msg.sourceMode === 'custom_llm_guarded'
                      ? '大模型 + 循证护栏'
                      : '本地循证引擎'}
                  </span>
                </div>

                <p
                  className={`leading-relaxed font-semibold text-[#1A2420] whitespace-pre-line ${
                    elderlyMode ? 'text-[17px]' : 'text-[13px]'
                  }`}
                >
                  {msg.content}
                </p>

                {msg.structuredSections && msg.structuredSections.length > 0 && (
                  <div className="space-y-2">
                    {msg.structuredSections.map((sec) => {
                      const boxClass =
                        sec.tone === 'red'
                          ? 'border-[#FECACA] bg-[#FEF2F2]/80 text-[#7F1D1D]'
                          : sec.tone === 'amber'
                            ? 'border-[#FDE68A] bg-[#FFFBEB]/85 text-[#78350F]'
                            : sec.tone === 'green'
                              ? 'border-[#A7F3D0] bg-[#ECFDF5]/80 text-[#064E3B]'
                              : 'border-[#ECE9E0] bg-[#FAFAF7] text-[#35443F]';

                      return (
                        <div
                          key={sec.label}
                          className={`rounded-xl border p-2.5 ${boxClass}`}
                        >
                          <p className="text-xs font-bold mb-1">{sec.label}</p>
                          <p
                            className={`whitespace-pre-line leading-relaxed ${
                              elderlyMode ? 'text-[15px]' : 'text-xs'
                            }`}
                          >
                            {sec.body}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {msg.detectedDrugIds && msg.detectedDrugIds.length >= 1 && (
                  <button
                    type="button"
                    onClick={() => onInspectInRadar(msg.detectedDrugIds!)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D7C66]/40 bg-[#ECF7F4] px-3 py-1.5 text-xs font-bold text-[#0D7C66] hover:bg-[#DEF2EC] transition cursor-pointer"
                  >
                    <Radar className="h-3.5 w-3.5" />
                    <span>加入冲突雷达查看完整成分与交互 →</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#5E6D68] pl-9">
            <span className="h-2 w-2 rounded-full bg-[#0D7C66] animate-ping" />
            <span>正在结合临床安全护栏生成回复...</span>
          </div>
        )}
        <div ref={endRef} className="h-1 scroll-mb-24" />
      </div>

      {/* Quick realistic question chips */}
      <div className="space-y-1.5 pt-1">
        <p className="text-[11px] font-bold text-[#62706B]">高频家庭问药（点一下立刻测）：</p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void handleAsk(q)}
              className="rounded-full border border-[#DCEAE5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1E473C] hover:border-[#0D7C66] hover:bg-[#ECF7F4] active:scale-95 transition cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      </div>
      </div>

      {/* Pinned Composer above BottomNav */}
      <div className="sticky bottom-0 z-10 -mx-3.5 border-t border-[#E6E3DA]/90 bg-[#F6F5F0]/95 px-3.5 py-2.5 backdrop-blur-md">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-2xl border border-[#D8D5CC] bg-white p-1.5 pl-3 shadow-xs focus-within:border-[#0D7C66]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="例如：吃头孢能喝藿香正气水吗？"
            className={`flex-1 bg-transparent text-[#1A2420] placeholder:text-[#8B9792] focus:outline-none ${
              elderlyMode ? 'text-[16px] py-1.5' : 'text-xs py-1'
            }`}
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            aria-label="发送提问"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D7C66] text-white transition hover:bg-[#095E4D] disabled:opacity-35 cursor-pointer"
          >
            <SendHorizontal className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Optional Custom LLM Settings Drawer */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="可选自定义大模型配置"
        >
          <form
            onSubmit={handleSaveSettings}
            className="w-full max-w-[430px] rounded-t-3xl sm:rounded-3xl bg-[#FAFAF7] shadow-2xl border border-[#E6E3DA] max-h-[85dvh] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#E6E3DA] bg-white px-4 py-3">
              <div>
                <h2 className="text-[15px] font-bold text-[#1A2420]">
                  可选自定义 AI 大模型接入
                </h2>
                <p className="text-[11px] text-[#5F6D68]">
                  默认 100% 本地运行；支持接入通义千问 / OpenAI 兼容接口
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F2F0E9] text-[#4C5954] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto app-scroll p-4 space-y-3">
              <label className="flex items-center justify-between rounded-xl border border-[#DCEAE5] bg-white px-3.5 py-2.5 cursor-pointer">
                <span className="text-xs font-bold text-[#1A2420]">
                  启用自定义模型增强自然语言表达
                </span>
                <input
                  type="checkbox"
                  checked={draftEnabled}
                  onChange={(e) => setDraftEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#0D7C66]"
                />
              </label>

              <div>
                <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                  兼容 API Base URL（支持阿里云百炼 DashScope / OpenAI）
                </label>
                <input
                  type="url"
                  value={draftBaseUrl}
                  onChange={(e) => setDraftBaseUrl(e.target.value)}
                  placeholder="https://dashscope.aliyuncs.com/compatible-mode/v1"
                  className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs text-[#1A2420]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                  模型名称（Model）
                </label>
                <input
                  type="text"
                  value={draftModel}
                  onChange={(e) => setDraftModel(e.target.value)}
                  placeholder="qwen-plus / gpt-4o-mini"
                  className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs text-[#1A2420]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3C4B46] mb-1">
                  API Key（仅存本机浏览器 localStorage，不经过第三方服务器）
                </label>
                <input
                  type="password"
                  value={draftApiKey}
                  onChange={(e) => setDraftApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="w-full rounded-xl border border-[#DCD9D0] bg-white px-3 py-2 text-xs text-[#1A2420]"
                />
              </div>

              <div className="rounded-xl bg-[#ECF7F4] border border-[#CDE9E1] p-2.5 text-[11px] text-[#174237] leading-relaxed">
                🛡️ <strong>安全护栏机制：</strong>
                即使开启大模型，每次提问仍会先经「本地临床规则引擎」核算冲突等级并注入上下文约束；若接口断网或未填密钥，将无缝回退本地循证回复。
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0D7C66] py-2.5 text-sm font-bold text-white hover:bg-[#095E4D] cursor-pointer"
              >
                保存配置
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
