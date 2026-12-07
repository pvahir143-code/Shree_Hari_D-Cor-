import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  Pencil,
  Plus,
  Ruler,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { CatalogItem, DecorCategory } from '../../types/erp';
import { CATEGORY_META, formatINR } from '../../utils/calculations';
import { exportStockCsv, triggerFileDownload } from '../../utils/accounting';

interface CatalogTabProps {
  catalog: CatalogItem[];
  onSaveItem: (item: CatalogItem, isNew: boolean) => void;
  onDeleteItem: (id: string) => void;
  onUseInMeasurement: (item: CatalogItem) => void;
  initialCreateMode?: boolean;
  onConsumeCreateMode?: () => void;
  onBackToHub?: () => void;
}

const CATEGORIES: DecorCategory[] = [
  'curtains',
  'blinds',
  'sofa',
  'wallpaper',
  'flooring',
  'mattress',
];

function createBlankItem(category: DecorCategory): CatalogItem {
  const prefix = category.slice(0, 3).toUpperCase();
  return {
    id: `cat-${Date.now()}`,
    code: `${prefix}-${Math.floor(100 + Math.random() * 899)}`,
    name: '',
    brand: '',
    category,
    unit: CATEGORY_META[category].defaultUnit,
    fabricWidthIn: category === 'curtains' || category === 'sofa' ? 54 : 0,
    rate: 0,
    purchaseRate: 0,
    taxPct: 5,
    stockQty: 0,
    minStockAlert: 10,
    laborRate: 0,
    inStock: true,
    notes: '',
  };
}

export function CatalogTab({
  catalog,
  onSaveItem,
  onDeleteItem,
  onUseInMeasurement,
  initialCreateMode = false,
  onConsumeCreateMode,
  onBackToHub,
}: CatalogTabProps) {
  const [filterCat, setFilterCat] = useState<DecorCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(initialCreateMode);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<CatalogItem>(() => createBlankItem('curtains'));

  useEffect(() => {
    if (initialCreateMode) {
      setEditingId(null);
      setDraft(createBlankItem('curtains'));
      setShowForm(true);
      onConsumeCreateMode?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCreateMode]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((item) => {
      if (filterCat !== 'all' && item.category !== filterCat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    });
  }, [catalog, filterCat, search]);

  const stockStats = useMemo(() => {
    const totalCostValue = catalog.reduce(
      (s, i) => s + Math.round((i.stockQty || 0) * (i.purchaseRate || 0)),
      0
    );
    const lowStockCount = catalog.filter((i) => i.stockQty <= i.minStockAlert).length;
    return { totalCostValue, lowStockCount };
  }, [catalog]);

  const openAddForm = () => {
    setEditingId(null);
    setDraft(createBlankItem(filterCat === 'all' ? 'curtains' : filterCat));
    setShowForm(true);
  };

  const openEditForm = (item: CatalogItem) => {
    setEditingId(item.id);
    setDraft({ ...item });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim() || !draft.code.trim()) return;
    const stockQty = Math.max(0, Number(draft.stockQty) || 0);
    onSaveItem(
      {
        ...draft,
        code: draft.code.trim().toUpperCase(),
        name: draft.name.trim(),
        stockQty,
        inStock: stockQty > 0,
      },
      editingId === null
    );
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <div className="space-y-4">
      {showForm && (
        <section className="bg-white border border-[#c69c3e] rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#dfe6ec]">
            <h2 className="text-base font-bold text-[#093d50]">
              {editingId ? 'Edit Inventory Item' : 'Add Product to Inventory & Catalog'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Item / SKU Code *
                </label>
                <input
                  type="text"
                  required
                  value={draft.code}
                  onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
                  placeholder="CUR-115"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                <select
                  value={draft.category}
                  onChange={(e) => {
                    const cat = e.target.value as DecorCategory;
                    setDraft({
                      ...draft,
                      category: cat,
                      unit: CATEGORY_META[cat].defaultUnit,
                    });
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_META[c].label} ({CATEGORY_META[c].gujarati})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Product / Fabric Title *
                </label>
                <input
                  type="text"
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. D'Decor Textured Blackout — Sand"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Brand / Catalog Book
                </label>
                <input
                  type="text"
                  value={draft.brand}
                  onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
                  placeholder="D'Decor / GM / Nilaya"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Unit</label>
                <select
                  value={draft.unit}
                  onChange={(e) =>
                    setDraft({ ...draft, unit: e.target.value as CatalogItem['unit'] })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Meter">Meter</option>
                  <option value="Sq.Ft">Sq.Ft</option>
                  <option value="Roll">Roll</option>
                  <option value="Running Ft">Running Ft</option>
                  <option value="Piece">Piece</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={draft.rate}
                  onChange={(e) => setDraft({ ...draft, rate: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Purchase Price (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={draft.purchaseRate}
                  onChange={(e) => setDraft({ ...draft, purchaseRate: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">GST Rate (%)</label>
                <input
                  type="number"
                  min="0"
                  max="28"
                  step="0.5"
                  value={draft.taxPct}
                  onChange={(e) => setDraft({ ...draft, taxPct: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Current Stock Qty
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={draft.stockQty}
                  onChange={(e) => setDraft({ ...draft, stockQty: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Low Stock Alert Qty
                </label>
                <input
                  type="number"
                  min="0"
                  value={draft.minStockAlert}
                  onChange={(e) => setDraft({ ...draft, minStockAlert: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Stitch / Fit Labor Rate (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={draft.laborRate}
                  onChange={(e) => setDraft({ ...draft, laborRate: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Fabric Width / Panna (in)
                </label>
                <input
                  type="number"
                  min="0"
                  value={draft.fabricWidthIn}
                  onChange={(e) => setDraft({ ...draft, fabricWidthIn: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Specification Notes
                </label>
                <input
                  type="text"
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  placeholder="GSM, warranty, washable finish..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="px-4 py-2 text-sm font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
              >
                {editingId ? 'Save Changes' : 'Add to Inventory'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Catalog & Inventory Master Card */}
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
                Items, Inventory Stock & Showroom Catalog (સ્ટોક અને ભાવપત્રક)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {catalog.length} SKUs · Stock Cost Value:{' '}
                <strong className="font-mono text-[#093d50]">
                  {formatINR(stockStats.totalCostValue)}
                </strong>
                {stockStats.lowStockCount > 0 && (
                  <span className="ml-2 font-bold text-amber-700">
                    · {stockStats.lowStockCount} Low Stock Alert(s)
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() =>
                triggerFileDownload(
                  exportStockCsv(catalog),
                  `inventory-stock-${new Date().toISOString().slice(0, 10)}.csv`,
                  'text/csv;charset=utf-8'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#0c536d] bg-white border border-[#b6d8e4] hover:bg-[#e8f3f7] rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Stock CSV
            </button>
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Item
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setFilterCat('all')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                filterCat === 'all'
                  ? 'bg-white text-[#093d50] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({catalog.length})
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  filterCat === cat
                    ? 'bg-white text-[#093d50] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {CATEGORY_META[cat].shortLabel}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by code, name, brand..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#c69c3e]"
            />
          </div>
        </div>

        {/* Catalog & Inventory Table */}
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No items match your search. Try another filter or add a new item.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#dfe6ec] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-xs border-b border-[#dfe6ec]">
                  <th className="py-2.5 px-3 font-bold">SKU</th>
                  <th className="py-2.5 px-3 font-bold">Product & Brand</th>
                  <th className="py-2.5 px-3 font-bold text-right">Stock</th>
                  <th className="py-2.5 px-3 font-bold text-right">Purchase</th>
                  <th className="py-2.5 px-3 font-bold text-right">Selling / GST</th>
                  <th className="py-2.5 px-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfe6ec]">
                {filtered.map((item) => {
                  const isOut = item.stockQty <= 0;
                  const isLow = !isOut && item.stockQty <= item.minStockAlert;
                  return (
                    <tr key={item.id} className={isLow || isOut ? 'bg-amber-50/35' : 'hover:bg-slate-50'}>
                      <td className="py-2.5 px-3 font-mono text-xs font-semibold text-[#0c536d] whitespace-nowrap">
                        {item.code}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#16232e]">{item.name}</div>
                        <div className="text-xs text-slate-500">
                          {item.brand || 'Showroom House'} · {CATEGORY_META[item.category].shortLabel}
                          {item.fabricWidthIn > 0 ? ` · ${item.fabricWidthIn}" panna` : ''}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div
                          className={`inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums ${
                            isOut
                              ? 'text-rose-700'
                              : isLow
                                ? 'text-amber-800'
                                : 'text-emerald-700'
                          }`}
                        >
                          {(isLow || isOut) && <AlertTriangle className="w-3 h-3" />}
                          <span>
                            {item.stockQty} {item.unit}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatINR(item.purchaseRate)}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="font-mono font-bold text-[#093d50] tabular-nums">
                          {formatINR(item.rate)}
                          <span className="text-xs font-normal text-slate-500">/{item.unit}</span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-500">
                          GST {item.taxPct}%
                          {item.laborRate > 0 ? ` · Fit ${formatINR(item.laborRate)}` : ''}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onUseInMeasurement(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#9c7420] bg-[#fbf6ea] border border-[#e5cf9b] hover:bg-[#f4e7c6] rounded-md cursor-pointer mr-1.5"
                        >
                          <Ruler className="w-3 h-3" />
                          Measure
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          title="Edit item"
                          className="p-1.5 text-[#0c536d] hover:bg-[#e8f3f7] rounded-md cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          title="Delete item"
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
