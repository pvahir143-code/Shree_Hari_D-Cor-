import { BarChart3, Clock, LayoutGrid, SlidersHorizontal } from 'lucide-react';
import type { MainNavTab } from '../types/erp';

interface BottomNavProps {
  activeTab: MainNavTab;
  onChangeTab: (tab: MainNavTab) => void;
  lowStockCount?: number;
}

const NAV_ITEMS: {
  id: MainNavTab;
  label: string;
  icon: typeof BarChart3;
}[] = [
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'activity', label: 'Activity', icon: Clock },
  { id: 'actions', label: 'Actions', icon: LayoutGrid },
  { id: 'more', label: 'More', icon: SlidersHorizontal },
];

export function BottomNav({ activeTab, onChangeTab, lowStockCount = 0 }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary Bottom Navigation"
      className="no-print fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-[#dfe6ec] shadow-[0_-3px_14px_rgba(9,61,80,0.08)]"
    >
      <div className="max-w-[1380px] mx-auto grid grid-cols-4 h-16">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] transition-colors cursor-pointer select-none ${
                active
                  ? 'text-[#093d50] font-bold'
                  : 'text-slate-500 hover:text-[#0c536d] font-medium'
              }`}
            >
              {active && (
                <span className="absolute top-0 inset-x-6 sm:inset-x-12 h-[3px] rounded-b-full bg-[#c69c3e]" />
              )}
              <span className="relative">
                <Icon
                  className={`w-5 h-5 ${active ? 'text-[#093d50] stroke-[2.25]' : 'text-slate-500'}`}
                />
                {item.id === 'reports' && lowStockCount > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-amber-600 text-white text-[9px] font-bold flex items-center justify-center">
                    {lowStockCount}
                  </span>
                )}
              </span>
              <span className="text-[11px] leading-none tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
