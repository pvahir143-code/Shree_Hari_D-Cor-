import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Pencil, Plus, Trash2, UserCheck } from 'lucide-react';
import type {
  DecorCategory,
  Party,
  PaymentRecord,
  ProjectStage,
  SaleInvoice,
} from '../../types/erp';
import { CATEGORY_META, formatINR } from '../../utils/calculations';
import { getCustomerReceivable } from '../../utils/accounting';
import { DecorCategoryIcon } from '../CategoryIcons';

interface PartyTabProps {
  parties: Party[];
  activeParty: Party | undefined;
  saleInvoices?: SaleInvoice[];
  payments?: PaymentRecord[];
  initialCreateMode?: boolean;
  onConsumeCreateMode?: () => void;
  onBackToHub?: () => void;
  onSelectParty: (id: string) => void;
  onSaveParty: (party: Party, isNew: boolean) => void;
  onDeleteParty: (id: string) => void;
  onProceedToMeasurements: () => void;
}

const ALL_CATEGORIES: DecorCategory[] = [
  'curtains',
  'blinds',
  'sofa',
  'wallpaper',
  'flooring',
  'mattress',
];

const STAGES: ProjectStage[] = [
  'Inquiry',
  'Measurement Done',
  'Quotation Sent',
  'Order Confirmed',
  'Completed',
];

function createBlankParty(count: number): Party {
  const today = new Date().toISOString().slice(0, 10);
  const seq = String(count + 1).padStart(2, '0');
  const qSeq = String(101 + count);
  return {
    id: `party-${Date.now()}`,
    code: `SHD-P${seq}`,
    name: '',
    mobile: '',
    city: 'Bhavnagar, Gujarat',
    address: '',
    architectName: '',
    gstin: '',
    stage: 'Inquiry',
    categories: ['curtains'],
    notes: '',
    createdAt: today,
    quoteNo: `SHD-2026-${qSeq}`,
    quoteDate: today,
    validityDays: 15,
    extraFittingWindows: 0,
    extraFittingRate: 300,
    miscCharges: 0,
    discountPct: 0,
    gstPct: 5,
    customQuoteItems: [],
    quoteNotes: [
      '50% advance required at order confirmation; balance payable prior to final site fitting.',
      'Delivery & installation within 7–10 working days from fabric finalization.',
      'Minor shade variation (3–5%) is inherent to textile & wallpaper dye lots.',
      'Subject to Bhavnagar jurisdiction.',
    ],
    orderStage: 'Pending Confirmation',
    deliveryDate: '',
    assignedKarigar: '',
    siteReady: false,
    hardwareOrdered: false,
    fabricReceived: false,
  };
}

export function PartyTab({
  parties,
  activeParty,
  saleInvoices = [],
  payments = [],
  initialCreateMode = false,
  onConsumeCreateMode,
  onBackToHub,
  onSelectParty,
  onSaveParty,
  onDeleteParty,
  onProceedToMeasurements,
}: PartyTabProps) {
  const [isNewMode, setIsNewMode] = useState(initialCreateMode);
  const [form, setForm] = useState<Party>(() =>
    initialCreateMode ? createBlankParty(parties.length) : activeParty ?? createBlankParty(parties.length)
  );
  const [filterStage, setFilterStage] = useState<ProjectStage | 'All'>('All');

  useEffect(() => {
    if (initialCreateMode) {
      setIsNewMode(true);
      setForm(createBlankParty(parties.length));
      onConsumeCreateMode?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCreateMode]);

  useEffect(() => {
    if (!isNewMode && activeParty) {
      setForm(activeParty);
    }
  }, [activeParty, isNewMode]);

  const toggleCategory = (cat: DecorCategory) => {
    setForm((prev) => {
      const exists = prev.categories.includes(cat);
      return {
        ...prev,
        categories: exists
          ? prev.categories.filter((c) => c !== cat)
          : [...prev.categories, cat],
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSaveParty({ ...form, name: form.name.trim() }, isNewMode);
    setIsNewMode(false);
  };

  const startNewParty = () => {
    setIsNewMode(true);
    setForm(createBlankParty(parties.length));
  };

  const filteredParties =
    filterStage === 'All' ? parties : parties.filter((p) => p.stage === filterStage);

  return (
    <div className="space-y-4">
      {/* Party Form Card */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-5">
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3.5 mb-4 border-b border-[#dfe6ec]">
          <div className="flex items-center gap-2.5">
            {onBackToHub && (
              <button
                type="button"
                onClick={onBackToHub}
                className="p-2 rounded-lg bg-slate-50 border border-[#dfe6ec] text-[#093d50] hover:bg-slate-100 cursor-pointer"
                aria-label="Back to Actions"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <h2 className="text-base font-bold text-[#093d50]">
                {isNewMode ? 'Add New Customer / Site Inquiry' : 'Customer & Party Master (પાર્ટી / ગ્રાહક વિગત)'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isNewMode
                  ? 'Create a new customer profile for invoicing, site measurements & quotations.'
                  : `${form.code} · Quote ${form.quoteNo} · Created ${form.createdAt}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isNewMode ? (
              <button
                type="button"
                onClick={() => {
                  setIsNewMode(false);
                  if (activeParty) setForm(activeParty);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
            ) : (
              <button
                type="button"
                onClick={startNewParty}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-[#9c7420] bg-[#fbf6ea] border border-[#e5cf9b] rounded-lg hover:bg-[#f6ecd2] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                New Party
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Party / Client Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Rajeshbhai Patel (Shantivan)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e] focus:ring-2 focus:ring-[#c69c3e]/25"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mobile / WhatsApp No.
              </label>
              <input
                type="tel"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder="+91 98250 XXXXX"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e] focus:ring-2 focus:ring-[#c69c3e]/25"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Site City / Area
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Bhavnagar, Gujarat"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e] focus:ring-2 focus:ring-[#c69c3e]/25"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Full Site Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Bungalow / Flat no., Society, Landmark"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e] focus:ring-2 focus:ring-[#c69c3e]/25"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Project Stage
              </label>
              <select
                value={form.stage}
                onChange={(e) => setForm({ ...form, stage: e.target.value as ProjectStage })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#c69c3e] focus:ring-2 focus:ring-[#c69c3e]/25"
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Architect / Interior Designer
              </label>
              <input
                type="text"
                value={form.architectName}
                onChange={(e) => setForm({ ...form, architectName: e.target.value })}
                placeholder="e.g. Ar. Meet Mehta / Direct"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e] focus:ring-2 focus:ring-[#c69c3e]/25"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Party GSTIN (Optional)
              </label>
              <input
                type="text"
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                placeholder="24XXXXX0000X1Z5"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e] focus:ring-2 focus:ring-[#c69c3e]/25"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Party Code
              </label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e] focus:ring-2 focus:ring-[#c69c3e]/25"
              />
            </div>
          </div>

          {/* 6-Category Quick-Select Strip */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Required Decor Categories (પસંદ કરેલી કેટેગરી)
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {ALL_CATEGORIES.map((cat) => {
                const selected = form.categories.includes(cat);
                const meta = CATEGORY_META[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl border text-center transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#c69c3e] bg-[#fbf6ea] text-[#093d50]'
                        : 'border-[#dfe6ec] bg-slate-50/70 text-slate-600 hover:border-[#0c536d] hover:bg-[#e8f3f7]/60'
                    }`}
                  >
                    <DecorCategoryIcon
                      category={cat}
                      className={`w-5 h-5 ${selected ? 'text-[#9c7420]' : 'text-[#0c536d]'}`}
                    />
                    <span className="text-xs font-bold leading-tight">{meta.shortLabel}</span>
                    <span className="text-[11px] text-slate-500 leading-none">{meta.gujarati}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Site Notes & Preferences
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Color theme, blackout preference, track finish, delivery timeline..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e] focus:ring-2 focus:ring-[#c69c3e]/25"
            />
          </div>

          <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {isNewMode ? 'Save & Select Party' : 'Update Party Details'}
            </button>

            {!isNewMode && activeParty && (
              <button
                type="button"
                onClick={onProceedToMeasurements}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-[#9c7420] bg-[#fbf6ea] border border-[#e5cf9b] hover:bg-[#f4e7c6] rounded-lg transition-colors cursor-pointer"
              >
                <span>Go to Step 2: Site Measurement</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Party Directory Table */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-5">
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3.5 mb-3.5 border-b border-[#dfe6ec]">
          <div>
            <h3 className="text-sm font-bold text-[#093d50]">
              Showroom Party Directory ({filteredParties.length})
            </h3>
            <p className="text-xs text-slate-500">
              Select any party row to load their site measurements, quotation, and payment ledger.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(['All', ...STAGES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStage(st)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filterStage === st
                    ? 'bg-white text-[#093d50] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredParties.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            No parties in "{filterStage}" stage yet.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#dfe6ec] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-xs border-b border-[#dfe6ec]">
                  <th className="py-2.5 px-3 font-bold">Customer & Site</th>
                  <th className="py-2.5 px-3 font-bold">Mobile / Architect</th>
                  <th className="py-2.5 px-3 font-bold">Stage</th>
                  <th className="py-2.5 px-3 font-bold text-right">Receivable</th>
                  <th className="py-2.5 px-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfe6ec]">
                {filteredParties.map((p) => {
                  const isActive = p.id === activeParty?.id && !isNewMode;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => {
                        setIsNewMode(false);
                        onSelectParty(p.id);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-[#fbf6ea]/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#093d50] flex items-center gap-1.5">
                          {isActive && <UserCheck className="w-3.5 h-3.5 text-[#9c7420] shrink-0" />}
                          <span>{p.name}</span>
                        </div>
                        <div className="text-xs text-slate-500">
                          <span className="font-mono">{p.code}</span> · {p.city}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="text-xs font-mono text-slate-700">{p.mobile || '—'}</div>
                        <div className="text-xs text-slate-500">{p.architectName || 'Direct'}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`text-xs font-semibold ${
                            p.stage === 'Order Confirmed' || p.stage === 'Completed'
                              ? 'text-[#15803d]'
                              : p.stage === 'Quotation Sent'
                                ? 'text-[#9c7420]'
                                : 'text-[#0c536d]'
                          }`}
                        >
                          {p.stage}
                        </span>
                        <div className="text-[11px] text-slate-500">
                          {p.categories.map((c) => CATEGORY_META[c].shortLabel).join(' · ') || '—'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {(() => {
                          const ledger = getCustomerReceivable(p.id, saleInvoices, payments);
                          return (
                            <>
                              <div
                                className={`font-mono text-xs font-extrabold tabular-nums ${
                                  ledger.balance > 0 ? 'text-[#9c7420]' : 'text-emerald-700'
                                }`}
                              >
                                {formatINR(ledger.balance)}
                              </div>
                              <div className="text-[10px] font-mono text-slate-500">
                                Billed {formatINR(ledger.totalBilled)}
                              </div>
                            </>
                          );
                        })()}
                      </td>
                      <td
                        className="py-2.5 px-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewMode(false);
                            onSelectParty(p.id);
                          }}
                          title="Edit party"
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0c536d] hover:bg-[#e8f3f7] rounded-md cursor-pointer mr-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        {parties.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteParty(p.id)}
                            title="Delete party"
                            className="inline-flex items-center p-1.5 text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
