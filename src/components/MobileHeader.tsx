import { Accessibility, ShieldPlus } from 'lucide-react';

interface MobileHeaderProps {
  elderlyMode: boolean;
  onToggleElderlyMode: () => void;
}

export function MobileHeader({
  elderlyMode,
  onToggleElderlyMode,
}: MobileHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E6E3DA] bg-[#FAFAF7]/95 backdrop-blur-md">
      <div className="flex items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D7C66] text-white shadow-xs">
            <ShieldPlus className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1
                className={`font-bold tracking-tight text-[#17231E] truncate ${
                  elderlyMode ? 'text-xl' : 'text-[17px]'
                }`}
              >
                药安心
              </h1>
              <span className="rounded-md bg-[#ECF7F4] px-1.5 py-0.5 text-[10px] font-semibold text-[#0D7C66] border border-[#CDE9E1] shrink-0">
                家庭用药护航
              </span>
            </div>
            <p className="text-[11px] text-[#5B6863] truncate">
              成分排雷 · 效期守护 · 爸妈大字播报
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleElderlyMode}
          aria-pressed={elderlyMode}
          className={`flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition-all active:scale-95 shrink-0 cursor-pointer ${
            elderlyMode
              ? 'border-[#0D7C66] bg-[#0D7C66] text-white shadow-xs'
              : 'border-[#D5D2C8] bg-white text-[#2C3A35] hover:border-[#0D7C66]/50'
          }`}
        >
          <Accessibility className="h-3.5 w-3.5" />
          <span>{elderlyMode ? '大字开' : '大字版'}</span>
        </button>
      </div>
    </header>
  );
}
