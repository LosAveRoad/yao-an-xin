import {
  ArrowRight,
  CheckCircle2,
  Database,
  HeartHandshake,
  ShieldAlert,
  ShieldPlus,
  Sparkles,
} from 'lucide-react';
import { DRUGS } from '../data/drugs';
import { PAIR_INTERACTION_RULES } from '../data/interactions';
import type { AppTab, LifestyleFactorId } from '../types/medication';

interface DesktopCompanionProps {
  activeTab: AppTab;
  onJumpDemo: (
    tab: AppTab,
    presetDrugIds?: string[],
    factors?: LifestyleFactorId[],
    enableElderly?: boolean,
  ) => void;
}

export function DesktopCompanion({
  activeTab,
  onJumpDemo,
}: DesktopCompanionProps) {
  return (
    <aside className="hidden lg:flex lg:w-[390px] xl:w-[430px] shrink-0 flex-col justify-between py-2">
      <div className="space-y-6">
        {/* Brand lockup */}
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#CBE7DF] bg-[#ECF7F4] px-3 py-1 text-xs font-bold text-[#0D7C66]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>支付宝「智能体涌现奖」2026 · 生活好帮手赛道</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0D7C66] text-white shadow-sm">
              <ShieldPlus className="h-7 w-7" strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#15221D]">
                药安心
              </h1>
              <p className="text-sm font-medium text-[#52605B]">
                家庭用药安全与适老提醒助手
              </p>
            </div>
          </div>

          <p className="text-[13px] leading-relaxed text-[#465550]">
            专为中国家庭「工作外 8 小时」真实刚需打造：帮父母 10 秒看穿感冒药隐形重复成分（如
            999感冒灵 + 泰诺叠吃过量伤肝）、头孢配藿香正气水双硫仑致命风险，以及降压药西柚忌口与适老大字语音提醒。
          </p>
        </div>

        {/* Telemetry stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-[#E5E2D9] bg-white p-3">
            <p className="text-[11px] font-semibold text-[#606E69]">常备药库</p>
            <p className="mt-0.5 text-xl font-extrabold text-[#0D7C66] tabular-nums">
              {DRUGS.length} 种
            </p>
            <p className="text-[10px] text-[#7D8A85]">6 大高频家庭品类</p>
          </div>
          <div className="rounded-2xl border border-[#E5E2D9] bg-white p-3">
            <p className="text-[11px] font-semibold text-[#606E69]">循证规则</p>
            <p className="mt-0.5 text-xl font-extrabold text-[#DC2626] tabular-nums">
              {PAIR_INTERACTION_RULES.length + 8}+ 项
            </p>
            <p className="text-[10px] text-[#7D8A85]">成分重叠 + 饮食禁忌</p>
          </div>
          <div className="rounded-2xl border border-[#E5E2D9] bg-white p-3">
            <p className="text-[11px] font-semibold text-[#606E69]">零 Key 闭环</p>
            <p className="mt-0.5 text-xl font-extrabold text-[#1A2420]">100%</p>
            <p className="text-[10px] text-[#7D8A85]">纯端侧离线秒级运行</p>
          </div>
        </div>

        {/* Interactive 3-Step Judge Walkthrough */}
        <div className="rounded-2xl border border-[#E5E2D9] bg-white p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#0D7C66]">
              评委 10 秒快速体验导览
            </h2>
            <span className="text-[11px] text-[#788580]">点击直接联动右侧手机</span>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() =>
                onJumpDemo('radar', [
                  'cefuroxime',
                  'huoxiang_water',
                  'amlodipine',
                  'aspirin',
                  'ibuprofen',
                ])
              }
              className={`group flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left transition cursor-pointer ${
                activeTab === 'radar'
                  ? 'border-[#0D7C66] bg-[#ECF7F4]/70'
                  : 'border-[#ECE9E0] bg-[#FAFAF7] hover:border-[#0D7C66]/50'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <ShieldAlert className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#DC2626]" />
                <div>
                  <p className="text-xs font-bold text-[#1A2420]">
                    1. 冲突雷达 · 秒查「爸爸的感冒+降压药单」
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5B6863]">
                    触发头孢×藿香正气水双硫仑、阿司匹林×布洛芬出血与西柚禁忌
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#0D7C66] transition group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() =>
                onJumpDemo('radar', ['999-ganmaoling', 'tylenol', 'gankang'])
              }
              className="group flex w-full items-center justify-between gap-2 rounded-xl border border-[#ECE9E0] bg-[#FAFAF7] p-3 text-left transition hover:border-[#0D7C66]/50 cursor-pointer"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <Database className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#D97706]" />
                <div>
                  <p className="text-xs font-bold text-[#1A2420]">
                    2. 隐形重复成分 · 999感冒灵 + 泰诺 + 感康
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5B6863]">
                    精准核算对乙酰氨基酚叠加剂量，拦截急性伤肝风险
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#0D7C66] transition group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() => onJumpDemo('elderly', undefined, undefined, true)}
              className={`group flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left transition cursor-pointer ${
                activeTab === 'elderly'
                  ? 'border-[#0D7C66] bg-[#ECF7F4]/70'
                  : 'border-[#ECE9E0] bg-[#FAFAF7] hover:border-[#0D7C66]/50'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <HeartHandshake className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#0D7C66]" />
                <div>
                  <p className="text-xs font-bold text-[#1A2420]">
                    3. 适老关怀 · 大字语音播报 + Canvas 长图生成
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5B6863]">
                    一键切入高对比度大字版，真实中文语音朗读并导出 PNG 关怀卡
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#0D7C66] transition group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Footer trust badges */}
      <div className="mt-6 flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#606E69]">
        <span className="inline-flex items-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#0D7C66]" />
          移动端原生 WebView 适配
        </span>
        <span className="inline-flex items-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#0D7C66]" />
          隐私数据纯本地存储
        </span>
        <span className="inline-flex items-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#0D7C66]" />
          可选接入通义千问护栏
        </span>
      </div>
    </aside>
  );
}
