import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  IndianRupee,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { PurchaseInvoice, Supplier, SupplierPaymentRecord } from '../../types/erp';
import { formatINR } from '../../utils/calculations';
import { getSupplierPayable } from '../../utils/accounting';

interface SuppliersViewProps {
  suppliers: Supplier[];
  purchaseInvoices: PurchaseInvoice[];
  supplierPayments: SupplierPaymentRecord[];
  initialCreateMode?: boolean;
  onConsumeCreateMode?: () => void;
  onSaveSupplier: (supplier: Supplier, isNew: boolean) => void;
  onDeleteSupplier: (id: string) => void;
  onCreatePurchaseForSupplier: () => void;
  onPaySupplier: () => void;
  onBackToHub: () => void;
}

function createBlankSupplier(count: number): Supplier {
  return {
    id: `sup-${Date.now()}`,
    code: `SUP-${String(count + 1).padStart(2, '0')}`,
    name: '',
    contactPerson: '',
    mobile: '',
    city: 'Surat, Gujarat',
    address: '',
    gstin: '',
    category: 'Curtains & Upholstery Fabrics',
    openingBalance: 0,
    notes: '',
    createdAt: new Date().toISOString().slice(0, 10),
  };
}

export function SuppliersView({
  suppliers,
  purchaseInvoices,
  supplierPayments,
  initialCreateMode = false,
  onConsumeCreateMode,
  onSaveSupplier,
  onDeleteSupplier,
  onCreatePurchaseForSupplier,
  onPaySupplier,
  onBackToHub,
}: SuppliersViewProps) {
  const [showForm, setShowForm] = useState(initialCreateMode);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Supplier>(() => createBlankSupplier(suppliers.length));
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (initialCreateMode) {
      setEditingId(null);
      setDraft(createBlankSupplier(suppliers.length));
      setShowForm(true);
      onConsumeCreateMode?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCreateMode]);

  const openAdd = () => {
    setEditingId(null);
    setDraft(createBlankSupplier(suppliers.length));
    setShowForm(true);
  };

  const openEdit = (sup: Supplier) => {
    setEditingId(sup.id);
    setDraft({ ...sup });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    onSaveSupplier(
      {
        ...draft,
        name: draft.name.trim(),
        code: draft.code.trim().toUpperCase() || `SUP-${suppliers.length + 1}`,
        gstin: draft.gstin.trim().toUpperCase(),
      },
      editingId === null
    );
    setShowForm(false);
    setEditingId(null);
  };

  const enriched = useMemo(() => {
    return suppliers.map((s) => ({
      supplier: s,
      ledger: getSupplierPayable(s, purchaseInvoices, supplierPayments),
    }));
  }, [suppliers, purchaseInvoices, supplierPayments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return enriched;
    return enriched.filter(
      ({ supplier }) =>
        supplier.name.toLowerCase().includes(q) ||
        supplier.city.toLowerCase().includes(q) ||
        supplier.mobile.toLowerCase().includes(q) ||
        supplier.category.toLowerCase().includes(q)
    );
  }, [enriched, search]);

  const totalPayable = enriched.reduce((s, r) => s + r.ledger.balance, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToHub}
            className="p-2 rounded-lg bg-white border border-[#dfe6ec] text-[#093d50] hover:bg-slate-50 cursor-pointer"
            aria-label="Back to Actions"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#093d50]">
              Suppliers Master & Payables (વેપારી / સપ્લાયર ખાતા)
            </h2>
            <p className="text-xs text-slate-500">
              {suppliers.length} registered vendors · Total Payable:{' '}
              <strong className="font-mono text-amber-800">{formatINR(totalPayable)}</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Supplier
        </button>
      </div>

      {showForm && (
        <section className="bg-white border border-[#c69c3e] rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#dfe6ec]">
            <h3 className="text-sm font-extrabold text-[#093d50]">
              {editingId ? `Edit Supplier (${draft.code})` : 'Add New Supplier / Vendor'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Supplier Business Name *
                </label>
                <input
                  type="text"
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. D'Decor Wholesale Surat"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Contact Person
                </label>
                <input
                  type="text"
                  value={draft.contactPerson}
                  onChange={(e) => setDraft({ ...draft, contactPerson: e.target.value })}
                  placeholder="Manager / Representative"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mobile No.</label>
                <input
                  type="tel"
                  value={draft.mobile}
                  onChange={(e) => setDraft({ ...draft, mobile: e.target.value })}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={draft.city}
                  onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">GSTIN</label>
                <input
                  type="text"
                  value={draft.gstin}
                  onChange={(e) => setDraft({ ...draft, gstin: e.target.value.toUpperCase() })}
                  placeholder="24XXXXX0000X1Z5"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Opening Payable (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={draft.openingBalance}
                  onChange={(e) =>
                    setDraft({ ...draft, openingBalance: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={draft.address}
                  onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                  placeholder="Market, Ring Road, Warehouse address"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Supply Category
                </label>
                <input
                  type="text"
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  placeholder="Fabrics, Tracks, Blinds..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {editingId ? 'Save Changes' : 'Add Supplier'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="bg-white border border-[#dfe6ec] rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-bold text-[#093d50]">
            Supplier Directory ({filtered.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search supplier, city, category..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {filtered.map(({ supplier, ledger }) => (
            <div
              key={supplier.id}
              className="border border-[#dfe6ec] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#0c536d]">
                    {supplier.code}
                  </span>
                  <strong className="text-sm font-bold text-[#16232e] truncate">
                    {supplier.name}
                  </strong>
                </div>
                <div className="text-xs text-slate-500">
                  {supplier.contactPerson ? `${supplier.contactPerson} · ` : ''}
                  {supplier.mobile || 'No phone'} · {supplier.city}
                </div>
                <div className="text-xs text-slate-500">
                  {supplier.category}
                  {supplier.gstin ? ` · GSTIN: ${supplier.gstin}` : ''}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 flex-wrap">
                <div className="text-left sm:text-right">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Payable Balance
                  </span>
                  <strong
                    className={`font-mono text-base font-extrabold tabular-nums ${
                      ledger.balance > 0 ? 'text-amber-800' : 'text-emerald-700'
                    }`}
                  >
                    {formatINR(ledger.balance)}
                  </strong>
                  <span className="block text-[11px] font-mono text-slate-500">
                    Billed {formatINR(ledger.totalPurchased)} · Paid {formatINR(ledger.totalPaid)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onCreatePurchaseForSupplier}
                    title="New Purchase Bill"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#0c536d] bg-[#e8f3f7] hover:bg-[#d5eaf2] rounded-lg cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Bill
                  </button>
                  {ledger.balance > 0 && (
                    <button
                      type="button"
                      onClick={onPaySupplier}
                      title="Record Payment Out"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg cursor-pointer"
                    >
                      <IndianRupee className="w-3.5 h-3.5" />
                      Pay
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(supplier)}
                    className="p-1.5 text-slate-600 hover:bg-slate-200/70 rounded-lg cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {suppliers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteSupplier(supplier.id)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
