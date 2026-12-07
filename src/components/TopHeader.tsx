import { useMemo, useRef, useState } from 'react';
import { Camera, Database, MapPin, Search, Settings, X } from 'lucide-react';
import type { CatalogItem, Party, ShowroomProfile, WorkflowTab } from '../types/erp';
import { DefaultShowroomLogo } from './CategoryIcons';
import { formatINR } from '../utils/calculations';

interface TopHeaderProps {
  profile: ShowroomProfile;
  parties: Party[];
  activePartyId: string;
  catalog: CatalogItem[];
  onSelectParty: (partyId: string) => void;
  onSelectCatalogJump: (item: CatalogItem) => void;
  onUploadLogo: (dataUrl: string) => void;
  onOpenSettings: (section: 'formulas' | 'profile') => void;
  onSwitchTab: (tab: WorkflowTab) => void;
}

export function TopHeader({
  profile,
  parties,
  activePartyId,
  catalog,
  onSelectParty,
  onSelectCatalogJump,
  onUploadLogo,
  onOpenSettings,
  onSwitchTab,
}: TopHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { matchedParties: [], matchedCatalog: [] };
    const matchedParties = parties
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.mobile.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          p.quoteNo.toLowerCase().includes(q)
      )
      .slice(0, 4);
    const matchedCatalog = catalog
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.brand.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q)
      )
      .slice(0, 5);
    return { matchedParties, matchedCatalog };
  }, [searchQuery, parties, catalog]);

  const hasResults =
    searchResults.matchedParties.length > 0 || searchResults.matchedCatalog.length > 0;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadLogo(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-gradient-to-r from-[#093d50] via-[#0c536d] to-[#136886] text-white border-b-[3px] border-[#c69c3e] shadow-sm">
      <div className="max-w-[1380px] mx-auto px-4 lg:px-6 py-2.5 flex items-center justify-between gap-4 flex-wrap">
        {/* Brand Left with Editable Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="ગૅલેરીમાંથી લોગો બદલવા અહીં ક્લિક કરો (Click to upload showroom logo)"
            className="relative w-12 h-12 rounded-full bg-white p-0.5 border-2 border-[#c69c3e] shadow-sm hover:scale-105 transition-transform shrink-0 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-[#f4d384]"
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
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#c69c3e] text-[#16232e] border border-white flex items-center justify-center">
              <Camera className="w-3 h-3" />
            </span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-[#f4d384] leading-tight tracking-tight whitespace-nowrap">
              {profile.brandName}
            </h1>
            <p className="text-[10px] font-bold tracking-[0.2em] text-slate-200 uppercase mt-0.5 whitespace-nowrap">
              {profile.tagline}
            </p>
          </div>
        </div>

        {/* Header Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Quick Global Search */}
          <div className="relative">
            <div className="flex items-center gap-2 bg-white/12 border border-white/25 rounded-lg px-3 py-1.5 focus-within:bg-white/18 focus-within:border-[#f4d384] transition-colors">
              <Search className="w-4 h-4 text-slate-200 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search Party / Code..."
                className="bg-transparent border-none text-white placeholder:text-slate-200/75 text-sm w-40 sm:w-48 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="text-slate-200 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {searchOpen && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 mt-1.5 w-80 bg-white text-[#16232e] rounded-xl border border-[#dfe6ec] shadow-xl overflow-hidden z-50">
                {!hasResults ? (
                  <div className="px-4 py-4 text-xs text-slate-500">
                    No party or catalog code matching "{searchQuery}".
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {searchResults.matchedParties.length > 0 && (
                      <div className="p-2">
                        <div className="px-2 py-1 text-[11px] font-semibold text-slate-500">
                          Parties & Sites
                        </div>
                        {searchResults.matchedParties.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onMouseDown={() => {
                              onSelectParty(p.id);
                              onSwitchTab('measurement');
                              setSearchQuery('');
                              setSearchOpen(false);
                            }}
                            className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#e8f3f7] transition-colors flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[#093d50] truncate">
                                {p.name}
                              </div>
                              <div className="text-xs text-slate-500 truncate">
                                {p.code} · {p.city}
                              </div>
                            </div>
                            <span className="text-xs font-mono text-[#9c7420] shrink-0">
                              {p.quoteNo}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.matchedCatalog.length > 0 && (
                      <div className="p-2">
                        <div className="px-2 py-1 text-[11px] font-semibold text-slate-500">
                          Catalog Items
                        </div>
                        {searchResults.matchedCatalog.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onMouseDown={() => {
                              onSelectCatalogJump(c);
                              setSearchQuery('');
                              setSearchOpen(false);
                            }}
                            className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#fbf6ea] transition-colors flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[#16232e] truncate">
                                {c.name}
                              </div>
                              <div className="text-xs text-slate-500">
                                {c.code} · {c.brand}
                              </div>
                            </div>
                            <span className="text-xs font-mono font-semibold text-[#0c536d] shrink-0 tabular-nums">
                              {formatINR(c.rate)}/{c.unit}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Active Party / Site Switcher */}
          <div className="flex items-center gap-1.5 bg-white/14 border border-white/25 rounded-lg px-2.5 py-1.5">
            <MapPin className="w-4 h-4 text-[#f4d384] shrink-0" />
            <select
              aria-label="Active Party"
              value={activePartyId}
              onChange={(e) => onSelectParty(e.target.value)}
              className="bg-transparent text-white text-sm font-semibold focus:outline-none cursor-pointer max-w-[180px] sm:max-w-[215px] truncate"
            >
              {parties.map((p) => (
                <option key={p.id} value={p.id} className="text-[#16232e] bg-white">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Backup & Showroom Profile */}
          <button
            type="button"
            onClick={() => onOpenSettings('profile')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold text-[#1a1405] bg-gradient-to-br from-[#e2bc67] to-[#be9230] border border-[#f4d384] hover:brightness-105 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Backup & Profile</span>
          </button>

          {/* Formulas & Settings */}
          <button
            type="button"
            onClick={() => onOpenSettings('formulas')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold text-white bg-white/14 border border-white/25 hover:bg-white/22 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span>Formulas</span>
          </button>
        </div>
      </div>
    </header>
  );
}
