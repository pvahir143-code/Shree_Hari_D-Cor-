import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calculator, Copy, Pencil, Plus, Trash2, X } from 'lucide-react';
import type {
  CatalogItem,
  CurtainStyle,
  DecorCategory,
  DimensionUnit,
  FormulaSettings,
  MeasurementItem,
  Party,
} from '../../types/erp';
import {
  CATEGORY_META,
  ROOM_PRESETS,
  computeMeasurement,
  formatINR,
} from '../../utils/calculations';
import { DecorCategoryIcon } from '../CategoryIcons';

interface MeasurementTabProps {
  party: Party;
  measurements: MeasurementItem[];
  catalog: CatalogItem[];
  formulas: FormulaSettings;
  preselectedCatalogItem: CatalogItem | null;
  onClearPreselectedCatalog: () => void;
  onSaveMeasurement: (item: MeasurementItem, isNew: boolean) => void;
  onDeleteMeasurement: (id: string) => void;
  onDuplicateMeasurement: (item: MeasurementItem) => void;
  onProceedToQuotation: () => void;
}

const CATEGORIES: DecorCategory[] = [
  'curtains',
  'blinds',
  'sofa',
  'wallpaper',
  'flooring',
  'mattress',
];

function createDraft(
  partyId: string,
  category: DecorCategory,
  catalog: CatalogItem[],
  formulas: FormulaSettings
): MeasurementItem {
  const firstMatch = catalog.find((c) => c.category === category);
  const defaultUnit: DimensionUnit =
    category === 'wallpaper' || category === 'flooring' || category === 'sofa' ? 'ft' : 'in';

  return {
    id: `meas-${Date.now()}`,
    partyId,
    room: 'Living Room',
    label:
      category === 'curtains'
        ? 'Main Window W1'
        : category === 'blinds'
          ? 'Window Blind B1'
          : category === 'wallpaper'
            ? 'Feature Wall'
            : category === 'sofa'
              ? 'L-Shape Main Sofa'
              : category === 'flooring'
                ? 'Room Floor Area'
                : 'King Bed Mattress',
    category,
    catalogItemId: firstMatch?.id ?? '',
    itemCode: firstMatch?.code ?? '',
    itemName: firstMatch?.name ?? `Custom ${CATEGORY_META[category].label}`,
    unit: defaultUnit,
    width: defaultUnit === 'in' ? 96 : 12,
    height: defaultUnit === 'in' ? 96 : 10,
    qty: 1,
    curtainStyle: 'pleat',
    fabricWidthIn: firstMatch?.fabricWidthIn || formulas.defaultFabricWidthIn,
    includeLining: category === 'curtains',
    liningRate: formulas.defaultLiningRatePerMtr,
    includeTrack: category === 'curtains',
    trackRate: formulas.defaultTrackRatePerFt,
    includeFitting: category === 'curtains',
    fittingWindows: 1,
    fittingRate: formulas.defaultCurtainFittingPerWindow,
    includedInQuote: true,
    materialRate: firstMatch?.rate ?? 500,
    laborRate:
      firstMatch?.laborRate ??
      (category === 'curtains'
        ? formulas.defaultStitchingPerPanel
        : category === 'wallpaper'
          ? formulas.wallpaperInstallPerRoll
          : 0),
    notes: '',
  };
}

export function MeasurementTab({
  party,
  measurements,
  catalog,
  formulas,
  preselectedCatalogItem,
  onClearPreselectedCatalog,
  onSaveMeasurement,
  onDeleteMeasurement,
  onDuplicateMeasurement,
  onProceedToQuotation,
}: MeasurementTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<MeasurementItem>(() =>
    createDraft(party.id, 'curtains', catalog, formulas)
  );
  const [roomFilter, setRoomFilter] = useState<string>('All');

  // Reset draft partyId when switching party
  useEffect(() => {
    setEditingId(null);
    setDraft(createDraft(party.id, 'curtains', catalog, formulas));
    setRoomFilter('All');
  }, [party.id]);

  // Apply preselected catalog item if jumped from Catalog tab
  useEffect(() => {
    if (preselectedCatalogItem) {
      setEditingId(null);
      const base = createDraft(party.id, preselectedCatalogItem.category, catalog, formulas);
      setDraft({
        ...base,
        catalogItemId: preselectedCatalogItem.id,
        itemCode: preselectedCatalogItem.code,
        itemName: preselectedCatalogItem.name,
        fabricWidthIn: preselectedCatalogItem.fabricWidthIn || formulas.defaultFabricWidthIn,
        materialRate: preselectedCatalogItem.rate,
        laborRate: preselectedCatalogItem.laborRate,
      });
      onClearPreselectedCatalog();
    }
  }, [preselectedCatalogItem, party.id, catalog, formulas, onClearPreselectedCatalog]);

  const categoryCatalog = useMemo(
    () => catalog.filter((c) => c.category === draft.category),
    [catalog, draft.category]
  );

  const liveCalc = useMemo(() => computeMeasurement(draft, formulas), [draft, formulas]);

  const uniqueRooms = useMemo(() => {
    const set = new Set(measurements.map((m) => m.room));
    return Array.from(set);
  }, [measurements]);

  const visibleMeasurements = useMemo(() => {
    if (roomFilter === 'All') return measurements;
    return measurements.filter((m) => m.room === roomFilter);
  }, [measurements, roomFilter]);

  const handleCategoryChange = (cat: DecorCategory) => {
    const next = createDraft(party.id, cat, catalog, formulas);
    setDraft({
      ...next,
      id: editingId ?? next.id,
      room: draft.room,
    });
  };

  const handleCatalogPick = (catalogId: string) => {
    const found = catalog.find((c) => c.id === catalogId);
    if (!found) {
      setDraft((prev) => ({ ...prev, catalogItemId: '' }));
      return;
    }
    setDraft((prev) => ({
      ...prev,
      catalogItemId: found.id,
      itemCode: found.code,
      itemName: found.name,
      fabricWidthIn: found.fabricWidthIn || formulas.defaultFabricWidthIn,
      materialRate: found.rate,
      laborRate: found.laborRate,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.room.trim() || !draft.label.trim()) return;
    const isNew = editingId === null;
    onSaveMeasurement(
      {
        ...draft,
        id: isNew ? `meas-${Date.now()}` : draft.id,
        partyId: party.id,
      },
      isNew
    );
    setEditingId(null);
    setDraft((prev) => ({
      ...createDraft(party.id, prev.category, catalog, formulas),
      room: prev.room,
    }));
  };

  const handleEditRow = (item: MeasurementItem) => {
    setEditingId(item.id);
    setDraft({ ...item });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(createDraft(party.id, draft.category, catalog, formulas));
  };

  return (
    <div className="space-y-4">
      {/* Measurement Entry & Live Calculator Card */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-5">
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3.5 mb-4 border-b border-[#dfe6ec]">
          <div>
            <h2 className="text-base font-bold text-[#093d50]">
              {editingId ? 'Edit Measurement Entry' : 'Add Room Site Measurement (સાઇટ માપ)'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Active Party: <strong className="text-slate-700">{party.name}</strong> · Auto-calculates panels, fabric meters, rolls & sq.ft using your showroom formulas.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cancel Edit
            </button>
          )}
        </div>

        {/* Category Selector Strip */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
          {CATEGORIES.map((cat) => {
            const active = draft.category === cat;
            const meta = CATEGORY_META[cat];
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#c69c3e] bg-[#fbf6ea] text-[#093d50]'
                    : 'border-[#dfe6ec] bg-slate-50/70 text-slate-600 hover:border-[#0c536d] hover:bg-[#e8f3f7]/60'
                }`}
              >
                <DecorCategoryIcon
                  category={cat}
                  className={`w-5 h-5 ${active ? 'text-[#9c7420]' : 'text-[#0c536d]'}`}
                />
                <span className="text-xs font-bold leading-tight">{meta.shortLabel}</span>
                <span className="text-[11px] text-slate-500 leading-none">{meta.gujarati}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Room Name *</label>
              <input
                list="room-presets-list"
                required
                value={draft.room}
                onChange={(e) => setDraft({ ...draft, room: e.target.value })}
                placeholder="Living Room"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e] focus:ring-2 focus:ring-[#c69c3e]/25"
              />
              <datalist id="room-presets-list">
                {ROOM_PRESETS.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Window / Wall / Position *
              </label>
              <input
                type="text"
                required
                value={draft.label}
                onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                placeholder="e.g. Main Window W1"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e] focus:ring-2 focus:ring-[#c69c3e]/25"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Select from Catalog (Auto-fills Rate & Width)
              </label>
              <select
                value={draft.catalogItemId}
                onChange={(e) => handleCatalogPick(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#c69c3e] focus:ring-2 focus:ring-[#c69c3e]/25"
              >
                <option value="">-- Custom / Manual Item --</option>
                {categoryCatalog.map((c) => (
                  <option key={c.id} value={c.id}>
                    [{c.code}] {c.name} — {formatINR(c.rate)}/{c.unit}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dimensions & Unit Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Unit</label>
              <select
                value={draft.unit}
                onChange={(e) => setDraft({ ...draft, unit: e.target.value as DimensionUnit })}
                className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#c69c3e]"
              >
                <option value="in">Inches (in)</option>
                <option value="ft">Feet (ft)</option>
                <option value="cm">Centimeters (cm)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {draft.category === 'sofa' ? `Length (${draft.unit})` : `Width (${draft.unit})`}
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                required
                value={draft.width || ''}
                onChange={(e) => setDraft({ ...draft, width: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {draft.category === 'sofa'
                  ? `Depth / Back (${draft.unit})`
                  : draft.category === 'flooring' || draft.category === 'mattress'
                    ? `Length (${draft.unit})`
                    : `Height (${draft.unit})`}
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                required={draft.category !== 'sofa'}
                value={draft.height || ''}
                onChange={(e) => setDraft({ ...draft, height: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Qty / Sets</label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={draft.qty}
                onChange={(e) => {
                  const nextQty = Math.max(1, Math.round(Number(e.target.value) || 1));
                  setDraft((prev) => ({
                    ...prev,
                    qty: nextQty,
                    fittingWindows:
                      prev.fittingWindows === prev.qty ? nextQty : prev.fittingWindows,
                  }));
                }}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Material Rate (₹/{CATEGORY_META[draft.category].defaultUnit})
              </label>
              <input
                type="number"
                min="0"
                value={draft.materialRate}
                onChange={(e) => setDraft({ ...draft, materialRate: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {draft.category === 'curtains'
                  ? 'Stitch / Panel (₹)'
                  : draft.category === 'wallpaper'
                    ? 'Paste / Roll (₹)'
                    : draft.category === 'flooring'
                      ? 'Fit / Sq.Ft (₹)'
                      : draft.category === 'sofa'
                        ? 'Make / Rft (₹)'
                        : 'Fitting / Unit (₹)'}
              </label>
              <input
                type="number"
                min="0"
                value={draft.laborRate}
                onChange={(e) => setDraft({ ...draft, laborRate: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e]"
              />
            </div>
          </div>

          {/* Curtain-specific options row */}
          {draft.category === 'curtains' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Stitching Style
                </label>
                <select
                  value={draft.curtainStyle}
                  onChange={(e) =>
                    setDraft({ ...draft, curtainStyle: e.target.value as CurtainStyle })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="pleat">American Pleat ({formulas.curtainGatherPleat}× gather)</option>
                  <option value="eyelet">Eyelet / Ring ({formulas.curtainGatherEyelet}× gather)</option>
                  <option value="ripple">Ripple Fold ({formulas.curtainGatherRipple}× gather)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Fabric Width / Panna (in)
                </label>
                <input
                  type="number"
                  min="24"
                  max="120"
                  value={draft.fabricWidthIn}
                  onChange={(e) => setDraft({ ...draft, fabricWidthIn: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex items-end gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer pb-2">
                  <input
                    type="checkbox"
                    checked={draft.includeLining}
                    onChange={(e) => setDraft({ ...draft, includeLining: e.target.checked })}
                    className="w-4 h-4 accent-[#0c536d]"
                  />
                  <span>Blackout Lining (₹/m)</span>
                </label>
                {draft.includeLining && (
                  <input
                    type="number"
                    min="0"
                    value={draft.liningRate}
                    onChange={(e) => setDraft({ ...draft, liningRate: Number(e.target.value) })}
                    className="w-20 px-2 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                )}
              </div>

              <div className="flex items-end gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer pb-2">
                  <input
                    type="checkbox"
                    checked={draft.includeTrack}
                    onChange={(e) => setDraft({ ...draft, includeTrack: e.target.checked })}
                    className="w-4 h-4 accent-[#0c536d]"
                  />
                  <span>Track / Rod (₹/ft)</span>
                </label>
                {draft.includeTrack && (
                  <input
                    type="number"
                    min="0"
                    value={draft.trackRate}
                    onChange={(e) => setDraft({ ...draft, trackRate: Number(e.target.value) })}
                    className="w-20 px-2 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                )}
              </div>
            </div>
          )}

          {/* Separate Curtain / Window Fitting Charge Option */}
          {(draft.category === 'curtains' || draft.category === 'blinds') && (
            <div className="bg-[#fbf6ea]/75 border border-[#e5cf9b] rounded-xl px-3.5 py-2.5 flex items-center justify-between flex-wrap gap-3">
              <label className="flex items-center gap-2 text-xs font-bold text-[#093d50] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.includeFitting}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      includeFitting: e.target.checked,
                      fittingWindows: Math.max(1, draft.fittingWindows || draft.qty || 1),
                      fittingRate: draft.fittingRate || formulas.defaultCurtainFittingPerWindow,
                    })
                  }
                  className="w-4 h-4 accent-[#9c7420]"
                />
                <span>
                  Add Separate Window Fitting Charge (બારી ફિટિંગ ચાર્જ)
                </span>
              </label>

              {draft.includeFitting ? (
                <div className="flex items-center flex-wrap gap-2.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-600">Windows:</span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={draft.fittingWindows}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          fittingWindows: Math.max(1, Math.round(Number(e.target.value))),
                        })
                      }
                      className="w-16 px-2 py-1 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-right"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-600">Rate / Window (₹):</span>
                    <input
                      type="number"
                      min="0"
                      step="50"
                      value={draft.fittingRate}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          fittingRate: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-24 px-2 py-1 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-right"
                    />
                  </div>
                  <span className="font-mono font-bold text-[#9c7420] tabular-nums">
                    = {formatINR(liveCalc.fittingCost)}
                  </span>
                </div>
              ) : (
                <span className="text-[11px] text-slate-500">
                  Off (uncheck for Sheer on same window, or add house-wide fitting in Quotation)
                </span>
              )}
            </div>
          )}

          {/* Custom Name & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Item Description / Fabric Name
              </label>
              <input
                type="text"
                value={draft.itemName}
                onChange={(e) => setDraft({ ...draft, itemName: e.target.value })}
                placeholder="Fabric or product title"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Fitting / Tailor Remarks
              </label>
              <input
                type="text"
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                placeholder="e.g. Ceiling channel, right-hand pull, center joint"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Live Calculation Trace Box */}
          <div className="bg-[#e8f3f7]/80 border border-dashed border-[#8ab8c9] rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#093d50]">
              <Calculator className="w-4 h-4 text-[#0c536d]" />
              <span>Live Formula Calculation Preview</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="bg-white/95 px-3 py-2 rounded-lg border border-[#cde3ec]">
                <span className="block text-[11px] text-slate-500">Computed Quantity</span>
                <strong className="text-sm font-mono tabular-nums text-[#093d50]">
                  {liveCalc.primaryQtyLabel}
                </strong>
              </div>
              <div className="bg-white/95 px-3 py-2 rounded-lg border border-[#cde3ec]">
                <span className="block text-[11px] text-slate-500">Material Cost</span>
                <strong className="text-sm font-mono tabular-nums text-[#093d50]">
                  {formatINR(liveCalc.materialCost)}
                </strong>
              </div>
              <div className="bg-white/95 px-3 py-2 rounded-lg border border-[#cde3ec]">
                <span className="block text-[11px] text-slate-500">
                  {draft.category === 'curtains' ? 'Stitching + Track' : 'Making / Work'}
                </span>
                <strong className="text-sm font-mono tabular-nums text-[#093d50]">
                  {formatINR(liveCalc.laborCost)}
                </strong>
              </div>
              <div className="bg-white/95 px-3 py-2 rounded-lg border border-[#cde3ec]">
                <span className="block text-[11px] text-slate-500">Window Fitting</span>
                <strong className="text-sm font-mono tabular-nums text-[#093d50]">
                  {liveCalc.fittingCost > 0
                    ? `${formatINR(liveCalc.fittingCost)} (${liveCalc.fittingWindows}w)`
                    : '—'}
                </strong>
              </div>
              <div className="bg-[#fbf6ea] px-3 py-2 rounded-lg border border-[#e5cf9b] col-span-2 sm:col-span-1">
                <span className="block text-[11px] text-[#9c7420] font-semibold">Line Total</span>
                <strong className="text-base font-mono tabular-nums font-bold text-[#9c7420]">
                  {formatINR(liveCalc.lineTotal)}
                </strong>
              </div>
            </div>

            <p className="text-xs font-mono text-slate-700 bg-white/80 px-3 py-1.5 rounded-md leading-relaxed">
              {liveCalc.formulaTrace}
            </p>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {editingId ? 'Save Measurement Update' : 'Add to Site Register'}
            </button>

            {measurements.length > 0 && (
              <button
                type="button"
                onClick={onProceedToQuotation}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-[#9c7420] bg-[#fbf6ea] border border-[#e5cf9b] hover:bg-[#f4e7c6] rounded-lg transition-colors cursor-pointer"
              >
                <span>Review Step 4: Quotation</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Room-wise Measurements Table */}
      <section className="bg-white border border-[#dfe6ec] rounded-xl p-5">
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3.5 mb-3.5 border-b border-[#dfe6ec]">
          <div>
            <h3 className="text-sm font-bold text-[#093d50]">
              Recorded Measurements for {party.name} ({visibleMeasurements.length})
            </h3>
            <p className="text-xs text-slate-500">
              All items below automatically update the Live Estimate Summary and Karigar Cutting Slip.
            </p>
          </div>

          {uniqueRooms.length > 1 && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              <button
                type="button"
                onClick={() => setRoomFilter('All')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  roomFilter === 'All'
                    ? 'bg-white text-[#093d50] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Rooms ({measurements.length})
              </button>
              {uniqueRooms.map((rm) => (
                <button
                  key={rm}
                  type="button"
                  onClick={() => setRoomFilter(rm)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                    roomFilter === rm
                      ? 'bg-white text-[#093d50] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {rm}
                </button>
              ))}
            </div>
          )}
        </div>

        {visibleMeasurements.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              No site measurements recorded for {party.name} yet.
            </p>
            <p className="text-xs text-slate-500">
              Pick a category above, enter window or wall dimensions, and click "Add to Site Register".
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#dfe6ec] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-xs border-b border-[#dfe6ec]">
                  <th className="py-2.5 px-3 font-bold">Room & Location</th>
                  <th className="py-2.5 px-3 font-bold">Category & Item</th>
                  <th className="py-2.5 px-3 font-bold text-right">Size (W × H)</th>
                  <th className="py-2.5 px-3 font-bold text-right">Computed Qty</th>
                  <th className="py-2.5 px-3 font-bold text-right">Line Total</th>
                  <th className="py-2.5 px-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfe6ec]">
                {visibleMeasurements.map((m) => {
                  const calc = computeMeasurement(m, formulas);
                  return (
                    <tr
                      key={m.id}
                      className={`hover:bg-slate-50 ${editingId === m.id ? 'bg-[#fbf6ea]/70' : ''}`}
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#093d50]">{m.room}</div>
                        <div className="text-xs text-slate-500">{m.label}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-800">{m.itemName}</div>
                        <div className="text-xs text-slate-500">
                          {CATEGORY_META[m.category].label}
                          {m.itemCode ? ` · ${m.itemCode}` : ''}
                          {m.notes ? ` · ${m.notes}` : ''}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <div>
                          {m.width} × {m.height} {m.unit}
                        </div>
                        {m.qty > 1 && <div className="text-slate-500">Qty: {m.qty}</div>}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{calc.primaryQtyLabel}</div>
                        <div className="text-slate-500">
                          Mat {formatINR(calc.materialCost)} + Work {formatINR(calc.laborCost)}
                          {calc.fittingCost > 0
                            ? ` + Fit ${formatINR(calc.fittingCost)} (${calc.fittingWindows}w)`
                            : ''}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-[#9c7420] tabular-nums whitespace-nowrap">
                        {formatINR(calc.lineTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleEditRow(m)}
                          title="Edit"
                          className="p-1.5 text-[#0c536d] hover:bg-[#e8f3f7] rounded-md cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateMeasurement(m)}
                          title="Duplicate for another window"
                          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMeasurement(m.id)}
                          title="Delete"
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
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
      </section>
    </div>
  );
}
