import { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import type { FormulaSettings, ShowroomProfile } from '../types/erp';
import { DEFAULT_FORMULAS } from '../data/seedData';

interface SettingsModalProps {
  open: boolean;
  initialSection: 'formulas' | 'profile';
  formulas: FormulaSettings;
  profile: ShowroomProfile;
  onClose: () => void;
  onUpdateFormulas: (next: FormulaSettings) => void;
  onUpdateProfile: (next: ShowroomProfile) => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
  onResetDemoData: () => void;
}

export function SettingsModal({
  open,
  initialSection,
  formulas,
  profile,
  onClose,
  onUpdateFormulas,
  onUpdateProfile,
  onExportJson,
  onImportJson,
  onResetDemoData,
}: SettingsModalProps) {
  const [section, setSection] = useState<'formulas' | 'profile'>(initialSection);
  const [confirmReset, setConfirmReset] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setSection(initialSection);
      setConfirmReset(false);
    }
  }, [open, initialSection]);

  if (!open) return null;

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

  const setFormulaNum = (key: keyof FormulaSettings, val: string) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return;
    onUpdateFormulas({ ...formulas, [key]: n });
  };

  return (
    <div
      className="no-print fixed inset-0 z-60 bg-[#093d50]/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border-t-4 border-t-[#c69c3e] max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pb-3.5 mb-4 border-b border-[#dfe6ec]">
          <div>
            <h2 className="text-base font-extrabold text-[#093d50]">
              Showroom Settings, Formulas & Data Backup
            </h2>
            <p className="text-xs text-slate-500">
              All changes save automatically in your browser and recalculate live estimates immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit mb-4">
          <button
            type="button"
            onClick={() => setSection('formulas')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-md cursor-pointer ${
              section === 'formulas'
                ? 'bg-white text-[#093d50] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Editable Calculation Formulas
          </button>
          <button
            type="button"
            onClick={() => setSection('profile')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-md cursor-pointer ${
              section === 'profile'
                ? 'bg-white text-[#093d50] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Showroom Profile & Backup
          </button>
        </div>

        {section === 'formulas' ? (
          <div className="space-y-4">
            {/* Curtain Formulas */}
            <div className="p-4 bg-slate-50 border border-[#dfe6ec] rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#093d50]">
                  Curtain Fabrication Formulas (પડદા ગણતરી)
                </h3>
                <button
                  type="button"
                  onClick={() => onUpdateFormulas({ ...DEFAULT_FORMULAS })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0c536d] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Defaults
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Pleat Gather (×)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formulas.curtainGatherPleat}
                    onChange={(e) => setFormulaNum('curtainGatherPleat', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Eyelet Gather (×)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formulas.curtainGatherEyelet}
                    onChange={(e) => setFormulaNum('curtainGatherEyelet', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Default Panna (in)
                  </label>
                  <input
                    type="number"
                    value={formulas.defaultFabricWidthIn}
                    onChange={(e) => setFormulaNum('defaultFabricWidthIn', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Hem Allowance (in)
                  </label>
                  <input
                    type="number"
                    value={formulas.curtainHemAllowanceIn}
                    onChange={(e) => setFormulaNum('curtainHemAllowanceIn', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Stitch / Panel (₹)
                  </label>
                  <input
                    type="number"
                    value={formulas.defaultStitchingPerPanel}
                    onChange={(e) => setFormulaNum('defaultStitchingPerPanel', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Track Rate / Ft (₹)
                  </label>
                  <input
                    type="number"
                    value={formulas.defaultTrackRatePerFt}
                    onChange={(e) => setFormulaNum('defaultTrackRatePerFt', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Lining / Mtr (₹)
                  </label>
                  <input
                    type="number"
                    value={formulas.defaultLiningRatePerMtr}
                    onChange={(e) => setFormulaNum('defaultLiningRatePerMtr', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Ripple Gather (×)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formulas.curtainGatherRipple}
                    onChange={(e) => setFormulaNum('curtainGatherRipple', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Fitting / Window (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={formulas.defaultCurtainFittingPerWindow}
                    onChange={(e) =>
                      setFormulaNum('defaultCurtainFittingPerWindow', e.target.value)
                    }
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>

            {/* Blinds, Wallpaper, Flooring, Sofa Formulas */}
            <div className="p-4 bg-slate-50 border border-[#dfe6ec] rounded-xl space-y-3">
              <h3 className="text-xs font-extrabold text-[#093d50]">
                Blinds, Wallpaper, Flooring & Sofa Rules
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Blinds Min Chargeable (sq.ft)
                  </label>
                  <input
                    type="number"
                    value={formulas.blindsMinSqFt}
                    onChange={(e) => setFormulaNum('blindsMinSqFt', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Wallpaper Coverage / Roll (sq.ft)
                  </label>
                  <input
                    type="number"
                    value={formulas.wallpaperSqFtPerRoll}
                    onChange={(e) => setFormulaNum('wallpaperSqFtPerRoll', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Wallpaper Wastage (%)
                  </label>
                  <input
                    type="number"
                    value={formulas.wallpaperWastagePct}
                    onChange={(e) => setFormulaNum('wallpaperWastagePct', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Wallpaper Install / Roll (₹)
                  </label>
                  <input
                    type="number"
                    value={formulas.wallpaperInstallPerRoll}
                    onChange={(e) => setFormulaNum('wallpaperInstallPerRoll', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Flooring Cutting Wastage (%)
                  </label>
                  <input
                    type="number"
                    value={formulas.flooringWastagePct}
                    onChange={(e) => setFormulaNum('flooringWastagePct', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Sofa Fabric (mtr per running ft)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    value={formulas.sofaMetersPerFt}
                    onChange={(e) => setFormulaNum('sofaMetersPerFt', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Showroom Letterhead Profile */}
            <div className="p-4 bg-slate-50 border border-[#dfe6ec] rounded-xl space-y-3">
              <h3 className="text-xs font-extrabold text-[#093d50]">
                Showroom Identity & Print Letterhead
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Header Brand Title
                  </label>
                  <input
                    type="text"
                    value={profile.brandName}
                    onChange={(e) => onUpdateProfile({ ...profile, brandName: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={profile.tagline}
                    onChange={(e) => onUpdateProfile({ ...profile, tagline: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Showroom Phone
                  </label>
                  <input
                    type="text"
                    value={profile.phone}
                    onChange={(e) => onUpdateProfile({ ...profile, phone: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Showroom GSTIN
                  </label>
                  <input
                    type="text"
                    value={profile.gstin}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, gstin: e.target.value.toUpperCase() })
                    }
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Showroom Address
                  </label>
                  <input
                    type="text"
                    value={profile.address}
                    onChange={(e) => onUpdateProfile({ ...profile, address: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Bank & UPI Details (Printed on Invoice)
                  </label>
                  <input
                    type="text"
                    value={profile.bankDetails}
                    onChange={(e) => onUpdateProfile({ ...profile, bankDetails: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Quotation Terms & Conditions
                  </label>
                  <textarea
                    rows={3}
                    value={profile.terms}
                    onChange={(e) => onUpdateProfile({ ...profile, terms: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              {profile.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, logoDataUrl: null })}
                  className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                >
                  Remove Custom Uploaded Logo (Revert to Monogram)
                </button>
              )}
            </div>

            {/* Backup & Transfer */}
            <div className="p-4 bg-[#fbf6ea]/70 border border-[#e5cf9b] rounded-xl space-y-3">
              <div>
                <h3 className="text-xs font-extrabold text-[#093d50]">
                  Multi-Device Backup & Restore (JSON Snapshot)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Export all parties, measurements, catalog prices, payments, and settings as a single file to transfer between showroom PC, tablet, or phone.
                </p>
              </div>

              <div className="flex items-center flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onExportJson}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Backup (.json)
                </button>

                <button
                  type="button"
                  onClick={() => importRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#9c7420] bg-white border border-[#e5cf9b] hover:bg-[#fbf6ea] rounded-lg cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Restore from Backup (.json)
                </button>
                <input
                  ref={importRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={handleImportFile}
                />

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="ml-auto text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                  >
                    Reset Demo Data
                  </button>
                ) : (
                  <div className="ml-auto flex items-center gap-2">
                    <span className="text-xs font-semibold text-red-700">Confirm reset?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onResetDemoData();
                        setConfirmReset(false);
                      }}
                      className="px-2.5 py-1 text-xs font-bold text-white bg-red-600 rounded-md cursor-pointer"
                    >
                      Yes, Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-2 py-1 text-xs font-semibold text-slate-600 bg-white border border-slate-300 rounded-md cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-4 mt-4 border-t border-[#dfe6ec]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-bold text-white bg-[#0c536d] hover:bg-[#093d50] rounded-lg cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
