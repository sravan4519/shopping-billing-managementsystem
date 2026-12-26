import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Plus, Search, X } from 'lucide-react';
import {
  filterShopTypes,
  getShopTypeDef,
  getShopTypeDisplayLabel,
  hasExactShopTypeMatch,
  SHOP_TYPES,
} from '../data/shopTypes';
import { AppLanguage, ShopTypeId } from '../types/shop';
import { ShopIcon } from './ShopIcon';

interface ShopTypePickerProps {
  language: AppLanguage;
  value: ShopTypeId;
  customValue: string;
  variant?: 'grid' | 'compact';
  onChange: (nextType: ShopTypeId, nextCustom: string) => void;
}

const PICKER_I18N: Record<
  AppLanguage,
  {
    searchPlaceholder: string;
    clearSearch: string;
    addCustomPrefix: string;
    addCustomSuffix: string;
    otherCustomTitle: string;
    otherCustomDesc: string;
    customInputLabel: string;
    customInputPlaceholder: string;
    noMatches: string;
    defaultUnitLabel: string;
    tracksExpiryLabel: string;
    servicesOrItemsNote: string;
    changeBtn: string;
    doneBtn: string;
    showingCount: (n: number) => string;
    selectedLabel: string;
  }
> = {
  en: {
    searchPlaceholder: 'Search shop type (e.g. kirana, cutting, salon, medical)...',
    clearSearch: 'Clear search',
    addCustomPrefix: 'Add',
    addCustomSuffix: 'as my shop type',
    otherCustomTitle: 'Other (Custom)',
    otherCustomDesc: 'Enter any shop or service type',
    customInputLabel: 'Your Custom Shop / Business Type',
    customInputPlaceholder: 'e.g. Bangle Store, Car Wash, Glass Works',
    noMatches: 'No listed shop type matches your search.',
    defaultUnitLabel: 'Default unit',
    tracksExpiryLabel: 'Expiry alerts on',
    servicesOrItemsNote: 'You can still add any custom item or service name anytime.',
    changeBtn: 'Change',
    doneBtn: 'Done',
    showingCount: (n) => `${n} ${n === 1 ? 'category' : 'categories'}`,
    selectedLabel: 'Selected',
  },
  te: {
    searchPlaceholder: 'షాప్ రకం వెతకండి (ఉదా. కిరాణా, కటింగ్, సెలూన్, మెడికల్)...',
    clearSearch: 'వెతుకులాట తొలగించు',
    addCustomPrefix: 'జోడించు:',
    addCustomSuffix: 'నా షాప్ రకంగా',
    otherCustomTitle: 'ఇతర షాప్ (మీరే రాయండి)',
    otherCustomDesc: 'మీ స్వంత వ్యాపారం లేదా సేవ పేరు రాయండి',
    customInputLabel: 'మీ స్వంత షాప్ / వ్యాపార రకం',
    customInputPlaceholder: 'ఉదా. గాజుల షాప్, కార్ వాష్, గ్లాస్ వర్క్స్',
    noMatches: 'మీ వెతుకులాటకు సరిపోయే షాప్ రకం జాబితాలో లేదు.',
    defaultUnitLabel: 'డిఫాల్ట్ యూనిట్',
    tracksExpiryLabel: 'గడువు అలర్ట్‌లు ఆన్',
    servicesOrItemsNote: 'మీరు ఎప్పుడైనా ఏ వస్తువు లేదా సేవ పేరైనా జోడించుకోవచ్చు.',
    changeBtn: 'మార్చు',
    doneBtn: 'పూర్తి',
    showingCount: (n) => `${n} రకాలు`,
    selectedLabel: 'ఎంచుకున్నది',
  },
  hi: {
    searchPlaceholder: 'दुकान का प्रकार खोजें (जैसे किराना, कटिंग, सैलून, मेडिकल)...',
    clearSearch: 'खोज साफ़ करें',
    addCustomPrefix: 'जोड़ें:',
    addCustomSuffix: 'मेरी दुकान के रूप में',
    otherCustomTitle: 'अन्य दुकान (कस्टम)',
    otherCustomDesc: 'अपना कोई भी व्यवसाय या सेवा लिखें',
    customInputLabel: 'आपकी दुकान / व्यवसाय का प्रकार',
    customInputPlaceholder: 'जैसे चूड़ी स्टोर, कार वॉश, ग्लास वर्क्स',
    noMatches: 'आपकी खोज से मेल खाने वाली दुकान सूची में नहीं है।',
    defaultUnitLabel: 'डिफ़ॉल्ट यूनिट',
    tracksExpiryLabel: 'एक्सपायरी अलर्ट चालू',
    servicesOrItemsNote: 'आप कभी भी कोई भी कस्टम सामान या सेवा जोड़ सकते हैं।',
    changeBtn: 'बदलें',
    doneBtn: 'हो गया',
    showingCount: (n) => `${n} श्रेणियां`,
    selectedLabel: 'चुना गया',
  },
};

export const ShopTypePicker: React.FC<ShopTypePickerProps> = ({
  language,
  value,
  customValue,
  variant = 'grid',
  onChange,
}) => {
  const p = PICKER_I18N[language];
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(variant === 'grid');

  const trimmedQuery = query.trim();
  const filtered = useMemo(() => {
    const list = filterShopTypes(query);
    return list.filter((st) => st.id !== 'other');
  }, [query]);

  const showAddCustomFromQuery = useMemo(() => {
    if (!trimmedQuery) return false;
    if (trimmedQuery.length > 80) return false;
    return !hasExactShopTypeMatch(trimmedQuery);
  }, [trimmedQuery]);

  const otherDef = useMemo(
    () => SHOP_TYPES.find((st) => st.id === 'other') ?? SHOP_TYPES[SHOP_TYPES.length - 1],
    []
  );

  const selectedDef = getShopTypeDef(value);
  const selectedLabel = getShopTypeDisplayLabel(value, language, customValue);

  const handleSelectBuiltIn = (id: ShopTypeId) => {
    if (id === 'other') {
      onChange('other', customValue);
    } else {
      onChange(id, '');
      if (variant === 'compact') {
        setExpanded(false);
        setQuery('');
      }
    }
  };

  const handleUseQueryAsCustom = () => {
    const clean = trimmedQuery.slice(0, 80);
    if (!clean) return;
    onChange('other', clean);
    setQuery('');
    if (variant === 'compact') {
      setExpanded(false);
    }
  };

  const pickerBody = (
    <div className="space-y-3">
      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={p.searchPlaceholder}
          aria-label={p.searchPlaceholder}
          className="w-full min-h-[44px] pl-10 pr-10 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label={p.clearSearch}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F4F6F8] absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Dynamic "+ Add [search text] as my shop type" action when not an exact match */}
      {showAddCustomFromQuery && (
        <button
          type="button"
          onClick={handleUseQueryAsCustom}
          className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border-2 border-dashed border-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1]/70 text-[#0F766E] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {p.addCustomPrefix} &ldquo;{trimmedQuery}&rdquo; {p.addCustomSuffix}
          </span>
        </button>
      )}

      {/* Result Count */}
      <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] font-medium text-[#6B7280]">
        <span>{p.showingCount(filtered.length)}</span>
        <span className="truncate text-[#0F766E]">
          {p.selectedLabel}: <strong className="font-semibold">{selectedLabel}</strong>
        </span>
      </div>

      {/* Searchable Category Grid / List */}
      <div
        className={
          variant === 'grid'
            ? 'max-h-[380px] sm:max-h-[440px] overflow-y-auto overscroll-contain ds-touch-scroll pr-0.5'
            : 'max-h-[280px] overflow-y-auto overscroll-contain ds-touch-scroll pr-0.5'
        }
      >
        {filtered.length === 0 && !showAddCustomFromQuery ? (
          <div className="p-4 text-center text-xs text-[#6B7280] bg-white border border-[#E5E7EB] rounded-xl">
            {p.noMatches}
          </div>
        ) : (
          <div
            className={
              variant === 'grid'
                ? 'grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5'
                : 'grid grid-cols-1 sm:grid-cols-2 gap-2'
            }
          >
            {filtered.map((shop) => {
              const selected = value === shop.id;
              return (
                <button
                  key={shop.id}
                  type="button"
                  onClick={() => handleSelectBuiltIn(shop.id)}
                  className={`relative p-3 rounded-xl border text-left transition-all cursor-pointer flex ${
                    variant === 'grid'
                      ? 'flex-col gap-2 min-h-[104px]'
                      : 'items-center gap-2.5 min-h-[48px]'
                  } ${
                    selected
                      ? 'bg-[#F0FDFA] border-[#0F766E] ring-2 ring-[#0F766E]/20'
                      : 'bg-white border-[#D1D5DB] hover:border-[#0F766E]/50 hover:bg-[#F9FAFB]'
                  }`}
                >
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#0F766E] text-white flex items-center justify-center shrink-0"
                    >
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                  <div
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      selected
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-[#F4F6F8] text-[#374151]'
                    }`}
                  >
                    <ShopIcon type={shop.id} className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0 pr-5">
                    <div className="text-xs sm:text-sm font-semibold text-[#111827] leading-snug break-words">
                      {shop.label[language]}
                    </div>
                    {variant === 'grid' && (
                      <div className="mt-0.5 text-[11px] text-[#6B7280] leading-snug line-clamp-2">
                        {shop.description[language]}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}

            {/* Permanent Other (Custom) Option */}
            <button
              type="button"
              onClick={() => handleSelectBuiltIn('other')}
              className={`relative p-3 rounded-xl border text-left transition-all cursor-pointer flex ${
                variant === 'grid'
                  ? 'flex-col gap-2 min-h-[104px]'
                  : 'items-center gap-2.5 min-h-[48px]'
              } ${
                value === 'other'
                  ? 'bg-[#F0FDFA] border-[#0F766E] ring-2 ring-[#0F766E]/20'
                  : 'bg-white border-dashed border-[#9CA3AF] hover:border-[#0F766E] hover:bg-[#F0FDFA]/40'
              }`}
            >
              {value === 'other' && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#0F766E] text-white flex items-center justify-center shrink-0"
                >
                  <Check className="w-3 h-3" />
                </span>
              )}
              <div
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  value === 'other'
                    ? 'bg-[#0F766E] text-white'
                    : 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]'
                }`}
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0 pr-5">
                <div className="text-xs sm:text-sm font-semibold text-[#111827] leading-snug">
                  {p.otherCustomTitle}
                </div>
                {variant === 'grid' && (
                  <div className="mt-0.5 text-[11px] text-[#6B7280] leading-snug">
                    {otherDef.description[language]}
                  </div>
                )}
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Custom shop type text input whenever "Other (Custom)" is active */}
      {value === 'other' && (
        <div className="p-3.5 bg-[#F0FDFA] border border-[#99F6E4] rounded-xl space-y-1.5">
          <label className="block text-xs font-semibold text-[#0F766E]">
            {p.customInputLabel}
          </label>
          <input
            type="text"
            maxLength={80}
            value={customValue}
            onChange={(e) => onChange('other', e.target.value)}
            placeholder={p.customInputPlaceholder}
            className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#99F6E4] rounded-lg text-[#111827] focus:outline-none focus:border-[#0F766E]"
          />
        </div>
      )}

      {/* Smart defaults helper chip (onboarding grid mode) */}
      {variant === 'grid' && (
        <div className="px-3.5 py-2.5 bg-white border border-[#E5E7EB] rounded-xl flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#4B5563]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#111827]">
            <ShopIcon type={value} className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>{selectedLabel}</span>
          </span>
          <span className="text-[#D1D5DB]" aria-hidden="true">
            •
          </span>
          <span>
            {p.defaultUnitLabel}: <strong className="font-mono text-[#111827]">{selectedDef.defaultUnit}</strong>
          </span>
          {selectedDef.tracksExpiry && (
            <>
              <span className="text-[#D1D5DB]" aria-hidden="true">
                •
              </span>
              <span className="text-[#0F766E] font-medium">{p.tracksExpiryLabel}</span>
            </>
          )}
          <span className="w-full text-[#6B7280]">{p.servicesOrItemsNote}</span>
        </div>
      )}
    </div>
  );

  if (variant === 'grid') {
    return pickerBody;
  }

  // Compact variant for Settings page
  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F9FAFB] hover:bg-[#F0FDFA]/50 border border-[#D1D5DB] rounded-lg flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <ShopIcon type={value} className="w-4 h-4 text-[#0F766E] shrink-0" />
          <span className="font-medium text-[#111827] truncate">{selectedLabel}</span>
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] shrink-0">
          <span>{expanded ? p.doneBtn : p.changeBtn}</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </button>

      {expanded && (
        <div className="p-3 bg-[#F4F6F8] border border-[#D1D5DB] rounded-xl">
          {pickerBody}
        </div>
      )}
    </div>
  );
};
