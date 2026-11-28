import {
  Archive,
  HeartHandshake,
  MessageSquareHeart,
  ShieldAlert,
} from 'lucide-react';
import type { AppTab, RiskLevel } from '../types/medication';

interface BottomNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  radarRiskLevel: RiskLevel;
  expiredCabinetCount: number;
  elderlyMode: boolean;
}

const TABS: Array<{
  id: AppTab;
  label: string;
  Icon: typeof ShieldAlert;
}> = [
  { id: 'radar', label: '冲突雷达', Icon: ShieldAlert },
  { id: 'cabinet', label: '家庭药箱', Icon: Archive },
  { id: 'elderly', label: '适老关怀', Icon: HeartHandshake },
  { id: 'qa', label: '智能问药', Icon: MessageSquareHeart },
];

export function BottomNav({
  activeTab,
  onChangeTab,
  radarRiskLevel,
  expiredCabinetCount,
  elderlyMode,
}: BottomNavProps) {
  return (
    <nav
      aria-label="主导航"
      className="sticky bottom-0 z-30 border-t border-[#E6E3DA] bg-white/95 backdrop-blur-md safe-pb"
    >
      <div className="grid grid-cols-4 px-1 pt-1.5">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          const showRadarDot = id === 'radar' && radarRiskLevel === 'red';
          const showCabinetBadge = id === 'cabinet' && expiredCabinetCount > 0;

          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#0D7C66]'
                  : 'text-[#65726D] hover:text-[#24322D]'
              }`}
            >
              <span
                className={`relative flex items-center justify-center rounded-full px-3 py-1 transition-colors ${
                  isActive ? 'bg-[#ECF7F4]' : ''
                }`}
              >
                <Icon
                  className={elderlyMode ? 'h-6 w-6' : 'h-5 w-5'}
                  strokeWidth={isActive ? 2.4 : 1.9}
                />
                {showRadarDot && (
                  <span className="absolute top-0.5 right-1.5 h-2 w-2 rounded-full bg-[#DC2626] ring-2 ring-white" />
                )}
                {showCabinetBadge && (
                  <span className="absolute -top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white tabular-nums ring-2 ring-white">
                    {expiredCabinetCount}
                  </span>
                )}
              </span>
              <span
                className={`font-semibold leading-tight ${
                  elderlyMode ? 'text-[13px]' : 'text-[11px]'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
