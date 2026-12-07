import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ListPlus,
  MessageSquareText,
  Pencil,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Ruler,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import type {
  CustomQuoteItem,
  FormulaSettings,
  MeasurementItem,
  Party,
  PartyFinancialSummary,
  ShowroomProfile,
} from '../../types/erp';
import {
  CATEGORY_META,
  ROOM_PRESETS,
  computeMeasurement,
  formatINR,
  getEffectiveQuoteTerms,
} from '../../utils/calculations';

interface QuotationTabProps {
  party: Party;
  measurements: MeasurementItem[];
  summary: PartyFinancialSummary;
  formulas: FormulaSettings;
  profile: ShowroomProfile;
  onUpdatePartyField: <K extends keyof Party>(field: K, value: Party[K]) => void;
  onUpdateMeasurement: (item: MeasurementItem) => void;
  onDeleteMeasurement: (id: string) => void;
  onPrintQuotation: () => void;
  onCopyWhatsApp: () => void;
  onOpenWhatsAppModal: () => void;
  onConfirmOrder: () => void;
  onConvertToSaleInvoice?: () => void;
  onGoToMeasurements: () => void;
}

const CUSTOM_UNITS = ['Pcs', 'Set', 'Window', 'Sq.Ft', 'Mtr', 'Running Ft', 'Lump Sum'];

export function QuotationTab({
  party,
  measurements,
  summary,
  formulas,
  profile,
  onUpdatePartyField,
  onUpdateMeasurement,
  onDeleteMeasurement,
  onPrintQuotation,
  onCopyWhatsApp,
  onOpenWhatsAppModal,
  onConfirmOrder,
  onConvertToSaleInvoice,
  onGoToMeasurements,
}: QuotationTabProps) {
  const [viewMode, setViewMode] = useState<'client' | 'detailed'>('client');

  // Inline measurement editor state
  const [editingMeasId, setEditingMeasId] = useState<string | null>(null);
  const [measDraft, setMeasDraft] = useState<MeasurementItem | null>(null);

  // Custom quotation items state
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [editingCustomId, setEditingCustomId] = useState<string | null>(null);
  const [customDraft, setCustomDraft] = useState<CustomQuoteItem>({
    id: '',
    room: 'Living Room',
    title: '',
    details: '',
    qty: 1,
    unit: 'Set',
    rate: 0,
    includedInQuote: true,
  });

  // New term/note input
  const [newTermText, setNewTermText] = useState('');

  const groupedByRoom = useMemo(() => {
    const map = new Map<string, MeasurementItem[]>();
    for (const m of measurements) {
      const list = map.get(m.room) ?? [];
      list.push(m);
      map.set(m.room, list);
    }
    return Array.from(map.entries());
  }, [measurements]);

  const curtainRoomSummary = useMemo(() => {
    const curtainItems = measurements.filter(
      (m) => m.category === 'curtains' && m.includedInQuote !== false
    );
    const unfittedCount = curtainItems
      .filter((m) => !m.includeFitting)
      .reduce((acc, m) => acc + Math.max(1, m.qty), 0);
    return { unfittedCount };
  }, [measurements]);

  const customItems = party.customQuoteItems ?? [];
  const effectiveTerms = useMemo(
    () => getEffectiveQuoteTerms(party, profile),
    [party, profile]
  );

  // Measurement inline handlers
  const startEditMeasurement = (m: MeasurementItem) => {
    setEditingMeasId(m.id);
    setMeasDraft({ ...m });
  };

  const saveEditMeasurement = () => {
    if (!measDraft) return;
    onUpdateMeasurement(measDraft);
    setEditingMeasId(null);
    setMeasDraft(null);
  };

  const toggleIncludeMeasurement = (m: MeasurementItem) => {
    onUpdateMeasurement({ ...m, includedInQuote: m.includedInQuote === false });
  };

  // Custom item handlers
  const openAddCustomItem = () => {
    setEditingCustomId(null);
    setCustomDraft({
      id: `cqi-${Date.now()}`,
      room: 'Living Room',
      title: '',
      details: '',
      qty: 1,
      unit: 'Set',
      rate: 0,
      includedInQuote: true,
    });
    setShowCustomForm(true);
  };

  const openEditCustomItem = (ci: CustomQuoteItem) => {
    setEditingCustomId(ci.id);
    setCustomDraft({ ...ci });
    setShowCustomForm(true);
  };

  const handleSaveCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customDraft.title.trim()) return;
    const cleaned: CustomQuoteItem = {
      ...customDraft,
      id: editingCustomId ?? `cqi-${Date.now()}`,
      room: customDraft.room.trim() || 'General',
      title: customDraft.title.trim(),
      details: customDraft.details.trim(),
      qty: Math.max(1, Number(customDraft.qty) || 1),
      rate: Math.max(0, Number(customDraft.rate) || 0),
    };
    const nextList = editingCustomId
      ? customItems.map((c) => (c.id === editingCustomId ? cleaned : c))
      : [...customItems, cleaned];
    onUpdatePartyField('customQuoteItems', nextList);
    setShowCustomForm(false);
    setEditingCustomId(null);
  };

  const toggleIncludeCustomItem = (id: string) => {
    onUpdatePartyField(
      'customQuoteItems',
      customItems.map((c) =>
        c.id === id ? { ...c, includedInQuote: c.includedInQuote === false } : c
      )
    );
  };

  const deleteCustomItem = (id: string) => {
    onUpdatePartyField(
      'customQuoteItems',
      customItems.filter((c) => c.id !== id)
    );
  };

  // Editable Quotation Terms / Bullet Points handlers
  const updateTermAt = (index: number, value: string) => {
    const base = [...effectiveTerms];
    base[index] = value;
    onUpdatePartyField('quoteNotes', base);
  };

  const removeTermAt = (index: number) => {
    const next = effectiveTerms.filter((_, idx) => idx !== index);
    onUpdatePartyField('quoteNotes', next);
  };

  const handleAddTerm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTermText.trim()) return;
    onUpdatePartyField('quoteNotes', [...effectiveTerms, newTermText.trim()]);
    setNewTermText('');
  };

  const resetTermsToDefault = () => {
    const defaults = profile.terms
      .split('\n')
      .map((line) => line.replace(/^\d+\.\s*/, '').trim())
      .filter(Boolean);
    onUpdatePartyField('quoteNotes', defaults);
  };

  const hasAnyQuoteItems = measurements.length > 0 || customItems.length > 0;

  return (
    <div className="space-y-4">
      {/* Quotation Header & Controls */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-5">
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3.5 mb-4 border-b border-[#dfe6ec]">
          <div>
            <h2 className="text-base font-bold text-[#093d50]">
              Editable Quotation & Estimate (અંદાજપત્રક / ક્વોટેશન)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Party: <strong className="text-slate-700">{party.name}</strong> · Check/uncheck items, edit any row inline, or add custom items and terms below.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('client')}
                className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  viewMode === 'client'
                    ? 'bg-white text-[#093d50] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Client View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('detailed')}
                className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  viewMode === 'detailed'
                    ? 'bg-white text-[#093d50] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Detailed Costing
              </button>
            </div>

            <button
              type="button"
              onClick={openAddCustomItem}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Custom Item / Point
            </button>
          </div>
        </div>

        {/* Editable Quote Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Quotation No.</label>
            <input
              type="text"
              value={party.quoteNo}
              onChange={(e) => onUpdatePartyField('quoteNo', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Quotation Date</label>
            <input
              type="date"
              value={party.quoteDate}
              onChange={(e) => onUpdatePartyField('quoteDate', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Validity (Days)</label>
            <input
              type="number"
              min="1"
              max="90"
              value={party.validityDays}
              onChange={(e) => onUpdatePartyField('validityDays', Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {/* Add / Edit Custom Quotation Point Form */}
        {showCustomForm && (
          <form
            onSubmit={handleSaveCustomItem}
            className="mb-4 p-4 bg-[#e8f3f7]/60 border border-[#8ab8c9] rounded-xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#093d50]">
                <ListPlus className="w-4 h-4 text-[#0c536d]" />
                <span>
                  {editingCustomId
                    ? 'Edit Custom Quotation Point'
                    : 'Add Custom Item / Point to Quotation'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCustomForm(false);
                  setEditingCustomId(null);
                }}
                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Room / Section
                </label>
                <input
                  list="quote-room-presets"
                  value={customDraft.room}
                  onChange={(e) => setCustomDraft({ ...customDraft, room: e.target.value })}
                  placeholder="Living Room / General"
                  className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <datalist id="quote-room-presets">
                  {ROOM_PRESETS.map((r) => (
                    <option key={r} value={r} />
                  ))}
                  <option value="Accessories" />
                  <option value="General / Services" />
                </datalist>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Item / Point Title *
                </label>
                <input
                  type="text"
                  required
                  value={customDraft.title}
                  onChange={(e) => setCustomDraft({ ...customDraft, title: e.target.value })}
                  placeholder="e.g. Curtain Tie-Backs, Pelmet Box, Motorized Remote"
                  className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Qty</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={customDraft.qty}
                  onChange={(e) =>
                    setCustomDraft({ ...customDraft, qty: Math.max(1, Number(e.target.value)) })
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Unit</label>
                <select
                  value={customDraft.unit}
                  onChange={(e) => setCustomDraft({ ...customDraft, unit: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  {CUSTOM_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Rate (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={customDraft.rate || ''}
                  onChange={(e) =>
                    setCustomDraft({ ...customDraft, rate: Math.max(0, Number(e.target.value)) })
                  }
                  placeholder="500"
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Description / Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={customDraft.details}
                  onChange={(e) => setCustomDraft({ ...customDraft, details: e.target.value })}
                  placeholder="Color, finish, brand, or fitting note"
                  className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>

              <div className="lg:col-span-2 flex items-end justify-between gap-2">
                <div className="text-xs">
                  <span className="text-slate-500 block">Line Amount</span>
                  <strong className="font-mono text-sm text-[#9c7420] tabular-nums">
                    {formatINR((customDraft.qty || 0) * (customDraft.rate || 0))}
                  </strong>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {editingCustomId ? 'Update Point' : 'Add to Quote'}
                </button>
              </div>
            </div>
          </form>
        )}

        {!hasAnyQuoteItems ? (
          <div className="py-10 text-center space-y-3 border border-dashed border-slate-300 rounded-xl">
            <p className="text-sm font-semibold text-slate-700">
              No items in this quotation yet.
            </p>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={onGoToMeasurements}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#0c536d] rounded-lg hover:bg-[#093d50] cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5" />
                Add Room Measurement
              </button>
              <button
                type="button"
                onClick={openAddCustomItem}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#9c7420] bg-[#fbf6ea] border border-[#e5cf9b] rounded-lg hover:bg-[#f4e7c6] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Custom Point
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Room-wise Measured Quotation Tables (Toggleable & Inline Editable) */}
            {groupedByRoom.map(([room, items]) => {
              const roomTotal = items
                .filter((m) => m.includedInQuote !== false)
                .reduce((acc, m) => acc + computeMeasurement(m, formulas).lineTotal, 0);
              const activeCount = items.filter((m) => m.includedInQuote !== false).length;

              return (
                <div key={room} className="border border-[#dfe6ec] rounded-lg overflow-hidden">
                  <div className="bg-[#e8f3f7]/80 px-3.5 py-2 flex items-center justify-between border-b border-[#dfe6ec]">
                    <span className="text-xs font-bold text-[#093d50]">
                      {room} · {activeCount}/{items.length} included
                    </span>
                    <span className="text-xs font-mono font-bold text-[#093d50] tabular-nums">
                      Room Total: {formatINR(roomTotal)}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-slate-50/80 text-slate-600 text-xs border-b border-[#dfe6ec]">
                          <th className="py-2 px-2.5 font-bold w-9 text-center">Inc.</th>
                          <th className="py-2 px-3 font-bold">Position & Product</th>
                          <th className="py-2 px-3 font-bold text-right">Size</th>
                          <th className="py-2 px-3 font-bold text-right">Qty / Calc</th>
                          {viewMode === 'detailed' && (
                            <>
                              <th className="py-2 px-3 font-bold text-right">Material</th>
                              <th className="py-2 px-3 font-bold text-right">Stitch/Track</th>
                              <th className="py-2 px-3 font-bold text-right">Fitting</th>
                            </>
                          )}
                          <th className="py-2 px-3 font-bold text-right">Amount</th>
                          <th className="py-2 px-2.5 font-bold text-right">Edit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#dfe6ec]">
                        {items.map((m) => {
                          const isIncluded = m.includedInQuote !== false;
                          const isEditing = editingMeasId === m.id && measDraft !== null;
                          const calc = computeMeasurement(isEditing ? measDraft : m, formulas);

                          if (isEditing && measDraft) {
                            return (
                              <tr key={m.id} className="bg-[#fbf6ea]/70">
                                <td colSpan={viewMode === 'detailed' ? 9 : 6} className="p-3">
                                  <div className="space-y-2.5">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                      <div>
                                        <label className="block text-[10px] font-bold text-slate-600">
                                          Room
                                        </label>
                                        <input
                                          type="text"
                                          value={measDraft.room}
                                          onChange={(e) =>
                                            setMeasDraft({ ...measDraft, room: e.target.value })
                                          }
                                          className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[10px] font-bold text-slate-600">
                                          Position / Window
                                        </label>
                                        <input
                                          type="text"
                                          value={measDraft.label}
                                          onChange={(e) =>
                                            setMeasDraft({ ...measDraft, label: e.target.value })
                                          }
                                          className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                                        />
                                      </div>
                                      <div className="sm:col-span-2">
                                        <label className="block text-[10px] font-bold text-slate-600">
                                          Product / Fabric Description
                                        </label>
                                        <input
                                          type="text"
                                          value={measDraft.itemName}
                                          onChange={(e) =>
                                            setMeasDraft({ ...measDraft, itemName: e.target.value })
                                          }
                                          className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                                        />
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                                      <div>
                                        <label className="block text-[10px] font-bold text-slate-600">
                                          Width ({measDraft.unit})
                                        </label>
                                        <input
                                          type="number"
                                          step="0.5"
                                          value={measDraft.width}
                                          onChange={(e) =>
                                            setMeasDraft({
                                              ...measDraft,
                                              width: Number(e.target.value),
                                            })
                                          }
                                          className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[10px] font-bold text-slate-600">
                                          Height ({measDraft.unit})
                                        </label>
                                        <input
                                          type="number"
                                          step="0.5"
                                          value={measDraft.height}
                                          onChange={(e) =>
                                            setMeasDraft({
                                              ...measDraft,
                                              height: Number(e.target.value),
                                            })
                                          }
                                          className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[10px] font-bold text-slate-600">
                                          Qty
                                        </label>
                                        <input
                                          type="number"
                                          min="1"
                                          value={measDraft.qty}
                                          onChange={(e) =>
                                            setMeasDraft({
                                              ...measDraft,
                                              qty: Math.max(1, Number(e.target.value)),
                                            })
                                          }
                                          className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[10px] font-bold text-slate-600">
                                          Material Rate (₹)
                                        </label>
                                        <input
                                          type="number"
                                          min="0"
                                          value={measDraft.materialRate}
                                          onChange={(e) =>
                                            setMeasDraft({
                                              ...measDraft,
                                              materialRate: Math.max(0, Number(e.target.value)),
                                            })
                                          }
                                          className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[10px] font-bold text-slate-600">
                                          Stitch / Work (₹)
                                        </label>
                                        <input
                                          type="number"
                                          min="0"
                                          value={measDraft.laborRate}
                                          onChange={(e) =>
                                            setMeasDraft({
                                              ...measDraft,
                                              laborRate: Math.max(0, Number(e.target.value)),
                                            })
                                          }
                                          className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[10px] font-bold text-slate-600">
                                          Fitting ({measDraft.includeFitting ? 'ON' : 'OFF'})
                                        </label>
                                        <div className="flex items-center gap-1">
                                          <input
                                            type="checkbox"
                                            checked={measDraft.includeFitting}
                                            onChange={(e) =>
                                              setMeasDraft({
                                                ...measDraft,
                                                includeFitting: e.target.checked,
                                                fittingWindows: Math.max(
                                                  1,
                                                  measDraft.fittingWindows || measDraft.qty
                                                ),
                                                fittingRate:
                                                  measDraft.fittingRate ||
                                                  formulas.defaultCurtainFittingPerWindow,
                                              })
                                            }
                                            className="w-4 h-4 accent-[#9c7420]"
                                          />
                                          {measDraft.includeFitting && (
                                            <input
                                              type="number"
                                              min="0"
                                              step="50"
                                              value={measDraft.fittingRate}
                                              onChange={(e) =>
                                                setMeasDraft({
                                                  ...measDraft,
                                                  fittingRate: Math.max(0, Number(e.target.value)),
                                                })
                                              }
                                              className="w-full px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                                            />
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
                                      <span className="text-xs font-mono font-bold text-[#9c7420]">
                                        Updated Line Total: {formatINR(calc.lineTotal)}
                                      </span>
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingMeasId(null);
                                            setMeasDraft(null);
                                          }}
                                          className="px-3 py-1 text-xs font-semibold text-slate-600 bg-white border border-slate-300 rounded-md cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                        <button
                                          type="button"
                                          onClick={saveEditMeasurement}
                                          className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold text-white bg-[#0c536d] rounded-md cursor-pointer"
                                        >
                                          <Check className="w-3.5 h-3.5" />
                                          Save Row
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            );
                          }

                          return (
                            <tr
                              key={m.id}
                              className={`transition-colors ${
                                !isIncluded
                                  ? 'bg-slate-50/80 opacity-55'
                                  : 'hover:bg-slate-50/70'
                              }`}
                            >
                              <td className="py-2.5 px-2.5 text-center">
                                <input
                                  type="checkbox"
                                  aria-label={`Include ${m.label} in quotation`}
                                  checked={isIncluded}
                                  onChange={() => toggleIncludeMeasurement(m)}
                                  className="w-4 h-4 accent-[#0c536d] cursor-pointer"
                                />
                              </td>
                              <td className="py-2.5 px-3">
                                <div
                                  className={`font-semibold text-[#16232e] ${
                                    !isIncluded ? 'line-through' : ''
                                  }`}
                                >
                                  {m.label}
                                  {!isIncluded && (
                                    <span className="ml-2 text-[11px] font-normal text-red-600 no-underline">
                                      (Excluded from quote)
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {m.itemName} · {CATEGORY_META[m.category].shortLabel}
                                  {m.category === 'curtains' && m.includeLining
                                    ? ' · Blackout Lining'
                                    : ''}
                                  {m.category === 'curtains' && m.includeTrack
                                    ? ' · Track Included'
                                    : ''}
                                  {calc.fittingCost > 0
                                    ? ` · Window Fitting (${calc.fittingWindows} win: ${formatINR(calc.fittingCost)})`
                                    : ''}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                                {m.width} × {m.height} {m.unit}
                                {m.qty > 1 ? ` (×${m.qty})` : ''}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                                {calc.primaryQtyLabel}
                              </td>
                              {viewMode === 'detailed' && (
                                <>
                                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap text-slate-700">
                                    {formatINR(calc.materialCost)}
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap text-slate-700">
                                    {formatINR(calc.laborCost)}
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap text-[#9c7420]">
                                    {calc.fittingCost > 0 ? formatINR(calc.fittingCost) : '—'}
                                  </td>
                                </>
                              )}
                              <td
                                className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                                  !isIncluded ? 'text-slate-400 line-through' : 'text-[#093d50]'
                                }`}
                              >
                                {formatINR(calc.lineTotal)}
                              </td>
                              <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => startEditMeasurement(m)}
                                  title="Edit item inline"
                                  className="p-1 text-[#0c536d] hover:bg-[#e8f3f7] rounded cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteMeasurement(m.id)}
                                  title="Remove item permanently"
                                  className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}

            {/* Custom Additional Items / Points Table */}
            <div className="border border-[#dfe6ec] rounded-lg overflow-hidden">
              <div className="bg-slate-100/90 px-3.5 py-2 flex items-center justify-between border-b border-[#dfe6ec]">
                <span className="text-xs font-bold text-[#093d50]">
                  Additional Quotation Items / Custom Points ({customItems.length})
                </span>
                <button
                  type="button"
                  onClick={openAddCustomItem}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0c536d] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Point
                </button>
              </div>

              {customItems.length === 0 ? (
                <div className="px-4 py-4 text-xs text-slate-500 flex items-center justify-between flex-wrap gap-2">
                  <span>
                    Need to add tie-backs, pelmet box, motorized remote, old rod removal, or any manual line item?
                  </span>
                  <button
                    type="button"
                    onClick={openAddCustomItem}
                    className="px-2.5 py-1 text-xs font-bold text-[#9c7420] bg-[#fbf6ea] border border-[#e5cf9b] rounded-md hover:bg-[#f4e7c6] cursor-pointer"
                  >
                    + Add Custom Item
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50/80 text-slate-600 text-xs border-b border-[#dfe6ec]">
                        <th className="py-2 px-2.5 font-bold w-9 text-center">Inc.</th>
                        <th className="py-2 px-3 font-bold">Room & Custom Point</th>
                        <th className="py-2 px-3 font-bold text-right">Qty × Rate</th>
                        <th className="py-2 px-3 font-bold text-right">Amount</th>
                        <th className="py-2 px-2.5 font-bold text-right">Edit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#dfe6ec]">
                      {customItems.map((ci) => {
                        const included = ci.includedInQuote !== false;
                        const total = Math.round((Number(ci.qty) || 0) * (Number(ci.rate) || 0));
                        return (
                          <tr
                            key={ci.id}
                            className={!included ? 'bg-slate-50/80 opacity-55' : 'hover:bg-slate-50'}
                          >
                            <td className="py-2.5 px-2.5 text-center">
                              <input
                                type="checkbox"
                                checked={included}
                                onChange={() => toggleIncludeCustomItem(ci.id)}
                                className="w-4 h-4 accent-[#0c536d] cursor-pointer"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <div className={`font-semibold text-[#16232e] ${!included ? 'line-through' : ''}`}>
                                {ci.title}
                              </div>
                              <div className="text-xs text-slate-500">
                                {ci.room || 'General'}
                                {ci.details ? ` · ${ci.details}` : ''}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                              {ci.qty} {ci.unit} × {formatINR(ci.rate)}
                            </td>
                            <td
                              className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                                !included ? 'text-slate-400 line-through' : 'text-[#093d50]'
                              }`}
                            >
                              {formatINR(total)}
                            </td>
                            <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openEditCustomItem(ci)}
                                title="Edit point"
                                className="p-1 text-[#0c536d] hover:bg-[#e8f3f7] rounded cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteCustomItem(ci.id)}
                                title="Remove point"
                                className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Separate Curtain / Window Fitting Charges Panel */}
            <div className="bg-[#fbf6ea]/75 border border-[#e5cf9b] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#9c7420]" />
                  <div>
                    <h3 className="text-xs font-extrabold text-[#093d50]">
                      Separate Curtain / Window Fitting Charges (અલગ બારી ફિટિંગ ચાર્જ)
                    </h3>
                    <p className="text-[11px] text-slate-600">
                      Add separate per-window fitting charges across all rooms here, or toggle per window on each row above.
                    </p>
                  </div>
                </div>
                {curtainRoomSummary.unfittedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdatePartyField('extraFittingWindows', curtainRoomSummary.unfittedCount);
                      if (!party.extraFittingRate) {
                        onUpdatePartyField(
                          'extraFittingRate',
                          formulas.defaultCurtainFittingPerWindow
                        );
                      }
                    }}
                    className="px-2.5 py-1 text-xs font-bold text-[#0c536d] bg-white border border-[#b6d8e4] hover:bg-[#e8f3f7] rounded-md cursor-pointer whitespace-nowrap"
                  >
                    Auto-fill {curtainRoomSummary.unfittedCount} remaining window(s)
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Extra Windows to Fit
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={party.extraFittingWindows}
                    onChange={(e) =>
                      onUpdatePartyField(
                        'extraFittingWindows',
                        Math.max(0, Math.round(Number(e.target.value)))
                      )
                    }
                    className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Fitting Rate / Window (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={party.extraFittingRate}
                    onChange={(e) =>
                      onUpdatePartyField('extraFittingRate', Math.max(0, Number(e.target.value)))
                    }
                    className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="bg-white/90 border border-[#e5cf9b] rounded-lg px-3 py-1.5">
                  <span className="block text-[10px] font-semibold text-slate-500">
                    Per-Room Window Fitting
                  </span>
                  <strong className="text-sm font-mono text-[#093d50] tabular-nums">
                    {formatINR(summary.itemFittingSubtotal)}
                  </strong>
                </div>
                <div className="bg-white border border-[#c69c3e] rounded-lg px-3 py-1.5">
                  <span className="block text-[10px] font-semibold text-[#9c7420]">
                    Total Fitting ({summary.totalFittingWindows} win)
                  </span>
                  <strong className="text-sm font-mono font-extrabold text-[#9c7420] tabular-nums">
                    {formatINR(summary.fittingSubtotal)}
                  </strong>
                </div>
              </div>
            </div>

            {/* Fully Editable Quotation Points / Terms & Conditions */}
            <div className="bg-slate-50 border border-[#dfe6ec] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="text-xs font-extrabold text-[#093d50]">
                    Quotation Terms & Notes Points (Add, Edit or Remove Points)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    These exact bullet points appear on this party&apos;s A4 Printout and WhatsApp Quote.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetTermsToDefault}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0c536d] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Showroom Defaults
                </button>
              </div>

              <div className="space-y-1.5">
                {effectiveTerms.map((term, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-slate-500 w-5 shrink-0">
                      {index + 1}.
                    </span>
                    <input
                      type="text"
                      value={term}
                      onChange={(e) => updateTermAt(index, e.target.value)}
                      className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e]"
                    />
                    <button
                      type="button"
                      onClick={() => removeTermAt(index)}
                      title="Remove point"
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-md cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddTerm} className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={newTermText}
                  onChange={(e) => setNewTermText(e.target.value)}
                  placeholder="Add a new quotation point or note (e.g. Free steam ironing after fitting)..."
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#0c536d] bg-white border border-[#b6d8e4] hover:bg-[#e8f3f7] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Point
                </button>
              </form>
            </div>

            {/* Primary Actions */}
            <div className="flex items-center justify-between flex-wrap gap-3 pt-1">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={onPrintQuotation}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print / Preview A4 Quotation
                </button>
                <button
                  type="button"
                  onClick={onCopyWhatsApp}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-[#9c7420] bg-[#fbf6ea] border border-[#e5cf9b] hover:bg-[#f4e7c6] rounded-lg cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                  Copy WhatsApp
                </button>
                <button
                  type="button"
                  onClick={onOpenWhatsAppModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                >
                  <MessageSquareText className="w-4 h-4 text-[#15803d]" />
                  Edit WhatsApp Text
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {onConvertToSaleInvoice && (
                  <button
                    type="button"
                    onClick={onConvertToSaleInvoice}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-[#093d50] bg-gradient-to-br from-[#e2bc67] to-[#c69c3e] hover:brightness-105 rounded-lg cursor-pointer"
                  >
                    <Receipt className="w-4 h-4" />
                    Convert to Sale Invoice
                  </button>
                )}
                <button
                  type="button"
                  onClick={onConfirmOrder}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Confirm Order → Karigar
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
