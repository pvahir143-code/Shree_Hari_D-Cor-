import { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Database,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Sliders,
  Store,
  Upload,
} from 'lucide-react';
import type {
  CatalogItem,
  ExpenseRecord,
  FormulaSettings,
  PaymentRecord,
  PurchaseInvoice,
  SaleInvoice,
  ShowroomProfile,
  SupplierPaymentRecord,
} from '../../types/erp';
import {
  exportExpensesCsv,
  exportPurchasesCsv,
  exportSalesCsv,
  exportStockCsv,
  triggerFileDownload,
} from '../../utils/accounting';
import { DefaultShowroomLogo } from '../CategoryIcons';

interface MoreSettingsViewProps {
  profile: ShowroomProfile;
  formulas: FormulaSettings;
  saleInvoices: SaleInvoice[];
  purchaseInvoices: PurchaseInvoice[];
  expenses: ExpenseRecord[];
  catalog: CatalogItem[];
  payments: PaymentRecord[];
  supplierPayments: SupplierPaymentRecord[];
  initialSection?: 'profile' | 'formulas' | 'backup';
  onUpdateProfile: (next: ShowroomProfile) => void;
  onUpdateFormulas: (next: FormulaSettings) => void;
  onUploadLogo: (dataUrl: string) => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
  onResetDemoData: () => void;
  onToast: (msg: string) => void;
}

export function MoreSettingsView({
  profile,
  formulas,
  saleInvoices,
  purchaseInvoices,
  expenses,
  catalog,
  payments,
  supplierPayments,
  initialSection = 'profile',
  onUpdateProfile,
  onUpdateFormulas,
  onUploadLogo,
  onExportJson,
  onImportJson,
  onResetDemoData,
  onToast,
}: MoreSettingsViewProps) {
  const [section, setSection] = useState<'profile' | 'formulas' | 'backup'>(initialSection);
  const [profileDraft, setProfileDraft] = useState<ShowroomProfile>(profile);
  const [formulaDraft, setFormulaDraft] = useState<FormulaSettings>(formulas);
  const [confirmReset, setConfirmReset] = useState(false);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const today = new Date().toISOString().slice(0, 10);

  const handleLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfileDraft((p) => ({ ...p, logoDataUrl: reader.result as string }));
        onUploadLogo(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#093d50]">
            Settings, GST Profile & Data Backup (સેટિંગ્સ અને બેકઅપ)
          </h2>
          <p className="text-xs text-slate-500">
            Configure showroom identity, GST/invoice defaults, decor formulas & multi-device backups
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#dfe6ec] rounded-xl">
          <button
            type="button"
            onClick={() => setSection('profile')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
              section === 'profile'
                ? 'bg-[#093d50] text-[#f4d384]'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            Business & GST
          </button>
          <button
            type="button"
            onClick={() => setSection('formulas')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
              section === 'formulas'
                ? 'bg-[#093d50] text-[#f4d384]'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Calculators
          </button>
          <button
            type="button"
            onClick={() => setSection('backup')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
              section === 'backup'
                ? 'bg-[#093d50] text-[#f4d384]'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            Data Backup
          </button>
        </div>
      </div>

      {/* SECTION 1: BUSINESS PROFILE & GST SETUP */}
      {section === 'profile' && (
        <section className="bg-white border border-[#dfe6ec] rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-4 pb-4 border-b border-[#dfe6ec] flex-wrap">
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="relative w-16 h-16 rounded-full border-2 border-[#c69c3e] bg-white p-0.5 shadow-xs cursor-pointer shrink-0"
            >
              {profile.logoDataUrl ? (
                <img
                  src={profile.logoDataUrl}
                  alt={profile.englishName}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <DefaultShowroomLogo className="w-full h-full rounded-full" />
              )}
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#c69c3e] text-[#093d50] border-2 border-white flex items-center justify-center">
                <Camera className="w-3 h-3" />
              </span>
            </button>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleLogoFile}
            />
            <div>
              <h3 className="text-sm font-extrabold text-[#093d50]">
                {profile.brandName} ({profile.englishName})
              </h3>
              <p className="text-xs text-slate-500">
                Tap logo to upload your showroom photo/logo. Appears in header, A4 quotations & tax invoices.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Showroom Brand Title (Gujarati / Display)
              </label>
              <input
                type="text"
                value={profileDraft.brandName}
                onChange={(e) => setProfileDraft({ ...profileDraft, brandName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Legal / English Business Name
              </label>
              <input
                type="text"
                value={profileDraft.englishName}
                onChange={(e) => setProfileDraft({ ...profileDraft, englishName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tagline</label>
              <input
                type="text"
                value={profileDraft.tagline}
                onChange={(e) => setProfileDraft({ ...profileDraft, tagline: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone / Mobile</label>
              <input
                type="text"
                value={profileDraft.phone}
                onChange={(e) => setProfileDraft({ ...profileDraft, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Showroom GSTIN
              </label>
              <input
                type="text"
                value={profileDraft.gstin}
                onChange={(e) =>
                  setProfileDraft({ ...profileDraft, gstin: e.target.value.toUpperCase() })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">UPI ID</label>
              <input
                type="text"
                value={profileDraft.upiId}
                onChange={(e) => setProfileDraft({ ...profileDraft, upiId: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Sale Invoice Prefix
              </label>
              <input
                type="text"
                value={profileDraft.invoicePrefix}
                onChange={(e) =>
                  setProfileDraft({ ...profileDraft, invoicePrefix: e.target.value.toUpperCase() })
                }
                placeholder="SHD-INV-26"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Default GST Rate (%)
              </label>
              <input
                type="number"
                min="0"
                max="28"
                step="0.5"
                value={profileDraft.defaultGstPct}
                onChange={(e) =>
                  setProfileDraft({
                    ...profileDraft,
                    defaultGstPct: Math.max(0, Number(e.target.value)),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={profileDraft.city}
                onChange={(e) => setProfileDraft({ ...profileDraft, city: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Showroom Full Address
              </label>
              <input
                type="text"
                value={profileDraft.address}
                onChange={(e) => setProfileDraft({ ...profileDraft, address: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Bank Account Details (Printed on Tax Invoices)
              </label>
              <input
                type="text"
                value={profileDraft.bankDetails}
                onChange={(e) => setProfileDraft({ ...profileDraft, bankDetails: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Default Terms & Conditions (One point per line)
              </label>
              <textarea
                rows={4}
                value={profileDraft.terms}
                onChange={(e) => setProfileDraft({ ...profileDraft, terms: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => {
                onUpdateProfile(profileDraft);
                onToast('Showroom business profile & GST defaults saved');
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Save Business Profile
            </button>
          </div>
        </section>
      )}

      {/* SECTION 2: EDITABLE SHOWROOM FORMULAS */}
      {section === 'formulas' && (
        <section className="bg-white border border-[#dfe6ec] rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-[#093d50]">
              Showroom Measurement Formulas & Default Charges
            </h3>
            <p className="text-xs text-slate-500">
              All curtain gather ratios, fabric widths, window fitting rates, and wastage margins update live across quotations.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {(
              [
                ['curtainGatherPleat', 'Curtain Gather (Pleat ×)', 0.1],
                ['curtainGatherEyelet', 'Curtain Gather (Eyelet ×)', 0.1],
                ['curtainGatherRipple', 'Curtain Gather (Ripple ×)', 0.1],
                ['defaultFabricWidthIn', 'Default Fabric Panna (in)', 1],
                ['curtainHemAllowanceIn', 'Curtain Hem Allowance (in)', 1],
                ['defaultStitchingPerPanel', 'Default Stitch / Panel (₹)', 10],
                ['defaultTrackRatePerFt', 'Default Track / Ft (₹)', 10],
                ['defaultLiningRatePerMtr', 'Default Lining / Mtr (₹)', 10],
                ['defaultCurtainFittingPerWindow', 'Window Fitting Charge (₹)', 50],
                ['blindsMinSqFt', 'Blinds Min Billable Sq.Ft', 1],
                ['wallpaperSqFtPerRoll', 'Wallpaper Coverage / Roll (sq.ft)', 1],
                ['wallpaperWastagePct', 'Wallpaper Wastage (%)', 1],
                ['wallpaperInstallPerRoll', 'Wallpaper Install / Roll (₹)', 50],
                ['flooringWastagePct', 'Flooring Wastage (%)', 1],
                ['sofaMetersPerFt', 'Sofa Fabric Mtr / Running Ft', 0.1],
              ] as [keyof FormulaSettings, string, number][]
            ).map(([field, label, step]) => (
              <div key={field}>
                <label className="block text-xs font-bold text-slate-700 mb-1">{label}</label>
                <input
                  type="number"
                  step={step}
                  min="0"
                  value={formulaDraft[field]}
                  onChange={(e) =>
                    setFormulaDraft({ ...formulaDraft, [field]: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => {
                onUpdateFormulas(formulaDraft);
                onToast('Calculation formulas saved');
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Save Formula Settings
            </button>
          </div>
        </section>
      )}

      {/* SECTION 3: DATA BACKUP, RESTORE & CSV EXPORTS */}
      {section === 'backup' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="bg-white border border-[#dfe6ec] rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-[#093d50]">
                Full ERP Backup & Multi-Device Transfer (JSON)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Your data is automatically saved locally on this device. Export a full JSON backup anytime to transfer to another mobile or desktop or keep a safe copy.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onExportJson}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0c536d] hover:bg-[#093d50] text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download Full Backup (.json)
              </button>

              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#fbf6ea] border border-[#e5cf9b] hover:bg-[#f4e7c6] text-[#9c7420] text-xs font-bold cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Restore Backup (.json)
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleImportFile}
              />
            </div>

            <div className="pt-3 border-t border-[#dfe6ec]">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset to Sample Showroom Data
                </button>
              ) : (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-rose-900">
                    Replace current records with demo data?
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-1 text-xs font-semibold bg-white border border-slate-300 rounded cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetDemoData();
                        setConfirmReset(false);
                      }}
                      className="px-3 py-1 text-xs font-bold text-white bg-rose-600 rounded cursor-pointer"
                    >
                      Confirm Reset
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="bg-white border border-[#dfe6ec] rounded-xl p-5 space-y-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#093d50]">
                Spreadsheet & CA / GST CSV Exports
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Download Excel-compatible CSV registers for accounting, GST filing, or stock audits.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  triggerFileDownload(
                    exportSalesCsv(saleInvoices, payments),
                    `sales-invoices-${today}.csv`,
                    'text/csv;charset=utf-8'
                  );
                  onToast('Downloaded Sales Register CSV');
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-[#dfe6ec] hover:bg-slate-50 text-left cursor-pointer"
              >
                <FileSpreadsheet className="w-5 h-5 text-[#0c536d] shrink-0" />
                <div>
                  <div className="text-xs font-bold text-[#16232e]">Sales Invoices CSV</div>
                  <div className="text-[11px] text-slate-500">{saleInvoices.length} records</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerFileDownload(
                    exportPurchasesCsv(purchaseInvoices, supplierPayments),
                    `purchase-bills-${today}.csv`,
                    'text/csv;charset=utf-8'
                  );
                  onToast('Downloaded Purchases Register CSV');
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-[#dfe6ec] hover:bg-slate-50 text-left cursor-pointer"
              >
                <FileSpreadsheet className="w-5 h-5 text-indigo-700 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-[#16232e]">Purchase Bills CSV</div>
                  <div className="text-[11px] text-slate-500">
                    {purchaseInvoices.length} records
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerFileDownload(
                    exportExpensesCsv(expenses),
                    `expenses-${today}.csv`,
                    'text/csv;charset=utf-8'
                  );
                  onToast('Downloaded Expenses CSV');
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-[#dfe6ec] hover:bg-slate-50 text-left cursor-pointer"
              >
                <FileSpreadsheet className="w-5 h-5 text-rose-700 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-[#16232e]">Expenses Ledger CSV</div>
                  <div className="text-[11px] text-slate-500">{expenses.length} records</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerFileDownload(
                    exportStockCsv(catalog),
                    `inventory-stock-${today}.csv`,
                    'text/csv;charset=utf-8'
                  );
                  onToast('Downloaded Inventory Stock CSV');
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-[#dfe6ec] hover:bg-slate-50 text-left cursor-pointer"
              >
                <FileSpreadsheet className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-[#16232e]">Inventory & Stock CSV</div>
                  <div className="text-[11px] text-slate-500">{catalog.length} SKUs</div>
                </div>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
