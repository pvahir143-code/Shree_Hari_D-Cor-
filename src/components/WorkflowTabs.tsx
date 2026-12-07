import {
  BookOpen,
  ChevronRight,
  ClipboardList,
  FileSpreadsheet,
  ReceiptIndianRupee,
  Ruler,
  Wrench,
} from 'lucide-react';
import type { WorkflowTab } from '../types/erp';

interface WorkflowTabsProps {
  activeTab: WorkflowTab;
  onSwitchTab: (tab: WorkflowTab) => void;
  counts: {
    parties: number;
    measurements: number;
    catalog: number;
    payments: number;
  };
}

const STEPS: { id: WorkflowTab; stepNum: string; label: string; icon: typeof ClipboardList }[] = [
  { id: 'party', stepNum: '1.', label: 'Party Details', icon: ClipboardList },
  { id: 'measurement', stepNum: '2.', label: 'Site Measurement', icon: Ruler },
  { id: 'catalog', stepNum: '3.', label: 'Catalog & Price List', icon: BookOpen },
  { id: 'quotation', stepNum: '4.', label: 'Quotation & Estimate', icon: FileSpreadsheet },
  { id: 'orders', stepNum: '5.', label: 'Order & Karigar Job', icon: Wrench },
  { id: 'billing', stepNum: '6.', label: 'Billing & Payments', icon: ReceiptIndianRupee },
];

export function WorkflowTabs({ activeTab, onSwitchTab, counts }: WorkflowTabsProps) {
  const getCount = (id: WorkflowTab): number | null => {
    if (id === 'party') return counts.parties;
    if (id === 'measurement') return counts.measurements;
    if (id === 'catalog') return counts.catalog;
    if (id === 'billing') return counts.payments;
    return null;
  };

  return (
    <nav
      aria-label="Showroom ERP Workflow"
      className="no-print bg-white border-b border-[#dfe6ec] sticky top-[70px] sm:top-[69px] z-30"
    >
      <div className="max-w-[1380px] mx-auto px-4 lg:px-6 flex items-center gap-0.5 overflow-x-auto scrollbar-thin">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          const isActive = activeTab === step.id;
          const count = getCount(step.id);

          return (
            <div key={step.id} className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => onSwitchTab(step.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-3 text-sm font-semibold border-b-[3px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-[#c69c3e] text-[#093d50] bg-[#fbf6ea]/70 font-bold'
                    : 'border-transparent text-slate-600 hover:text-[#0c536d] hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#9c7420]' : 'text-slate-400'}`} />
                <span>
                  {step.stepNum} {step.label}
                </span>
                {count !== null && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isActive ? 'text-[#9c7420]' : 'text-slate-400'
                    }`}
                  >
                    ({count})
                  </span>
                )}
              </button>
              {index < STEPS.length - 1 && (
                <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 mx-0.5" aria-hidden="true" />
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
