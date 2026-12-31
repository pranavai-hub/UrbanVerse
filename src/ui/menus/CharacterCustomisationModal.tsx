import React, { useMemo, useState } from 'react';
import {
  Check,
  Palette,
  RotateCcw,
  Save,
  Scissors,
  Shirt,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { PlayableCharacterId } from '../../types/game';
import {
  ACCESSORY_CATALOG,
  BUILTIN_CUSTOM_OUTFIT_PRESETS,
  CLOTHING_COLOR_SWATCHES,
  CharacterCustomisationProfile,
  FOOTWEAR_CATALOG,
  LOWER_GARMENT_CATALOG,
  NamedCustomOutfitPreset,
  UPPER_GARMENT_CATALOG,
  createDefaultCustomisationProfile,
} from '../../game/characters/clothingLibraryPhase89';
import {
  EXTENDED_HAIR_STYLE_LIBRARY,
  NATURAL_HAIR_PALETTE_OPTIONS,
} from '../../game/characters/hairPhysicsPhase88';

type CustomiserTab = 'presets' | 'clothing' | 'hair' | 'accessories';

export const CharacterCustomisationModal: React.FC = () => {
  const activeCharacter = useGameStore((s) => s.activeCharacter);
  const characterCustomisation = useGameStore((s) => s.characterCustomisation);
  const applyCharacterCustomisation = useGameStore((s) => s.applyCharacterCustomisation);
  const saveCustomOutfitPreset = useGameStore((s) => s.saveCustomOutfitPreset);
  const resetCharacterCustomisation = useGameStore((s) => s.resetCharacterCustomisation);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const [selectedChar, setSelectedChar] = useState<PlayableCharacterId>(activeCharacter);
  const [tab, setTab] = useState<CustomiserTab>('presets');
  const [presetNameInput, setPresetNameInput] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const committedProfile = characterCustomisation[selectedChar];
  const [draft, setDraft] = useState<CharacterCustomisationProfile>(() => ({
    ...committedProfile,
  }));

  const isDirty = useMemo(() => {
    return (
      draft.hairStyle !== committedProfile.hairStyle ||
      draft.hairColorHex !== committedProfile.hairColorHex ||
      draft.upperStyle !== committedProfile.upperStyle ||
      draft.lowerStyle !== committedProfile.lowerStyle ||
      draft.footwearStyle !== committedProfile.footwearStyle ||
      draft.accessory !== committedProfile.accessory ||
      draft.upperColorHex !== committedProfile.upperColorHex ||
      draft.upperAccentHex !== committedProfile.upperAccentHex ||
      draft.lowerColorHex !== committedProfile.lowerColorHex ||
      draft.shoeColorHex !== committedProfile.shoeColorHex ||
      draft.activePresetId !== committedProfile.activePresetId
    );
  }, [draft, committedProfile]);

  const handleSelectCharacter = (charId: PlayableCharacterId) => {
    setSelectedChar(charId);
    setDraft({ ...characterCustomisation[charId] });
    setNotice(null);
  };

  const applyPresetToDraft = (preset: NamedCustomOutfitPreset) => {
    setDraft((prev) => ({
      ...prev,
      characterId: selectedChar,
      activePresetId: preset.id,
      ...preset.profile,
    }));
    setNotice(`Previewing "${preset.name}" — click Apply Look to confirm.`);
  };

  const handleApplyAndClose = () => {
    applyCharacterCustomisation(selectedChar, draft);
    setNotice('Look applied and saved locally.');
  };

  const handleCancel = () => {
    setDraft({ ...committedProfile });
    setActiveModal('none');
  };

  const handleResetSignature = () => {
    resetCharacterCustomisation(selectedChar);
    const sig = createDefaultCustomisationProfile(selectedChar);
    setDraft(sig);
    setNotice(
      `Restored ${selectedChar === 'celeste' ? 'Celeste Morgan' : 'Phoenix Carter'} signature look.`
    );
  };

  const handleSavePreset = () => {
    const trimmed = presetNameInput.trim();
    if (!trimmed) return;
    saveCustomOutfitPreset(trimmed, draft);
    setPresetNameInput('');
    setNotice(`Saved custom preset "${trimmed}".`);
  };

  const availablePresets = useMemo(
    () => [
      ...characterCustomisation.savedPresets,
      ...BUILTIN_CUSTOM_OUTFIT_PRESETS.filter(
        (p) => p.forCharacter === 'any' || p.forCharacter === selectedChar
      ),
    ],
    [characterCustomisation.savedPresets, selectedChar]
  );

  const selectedHairMeta = EXTENDED_HAIR_STYLE_LIBRARY.find((h) => h.id === draft.hairStyle);
  const selectedUpperMeta = UPPER_GARMENT_CATALOG.find((u) => u.id === draft.upperStyle);
  const selectedLowerMeta = LOWER_GARMENT_CATALOG.find((l) => l.id === draft.lowerStyle);
  const selectedFootMeta = FOOTWEAR_CATALOG.find((f) => f.id === draft.footwearStyle);
  const selectedAccMeta = ACCESSORY_CATALOG.find((a) => a.id === draft.accessory);

  return (
    <div
      className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden"
      data-testid="character-customisation-modal"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-slate-950/60">
        <div>
          <div className="text-[11px] font-mono-tabular text-sky-400 uppercase tracking-widest">
            URBANVERSE · CHARACTER APPEARANCE &amp; WARDROBE
          </div>
          <h2 className="font-display font-bold text-xl sm:text-2xl text-white">
            Character Customisation
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`text-xs font-mono-tabular px-2.5 py-1 rounded ${
              isDirty
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
            }`}
          >
            {isDirty ? 'Previewing Unsaved Changes' : 'Saved Active Look'}
          </span>
          <button
            type="button"
            data-testid="customiser-close-btn"
            onClick={handleCancel}
            aria-label="Close character customisation"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Character Switch & Category Navigation */}
      <div className="px-5 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-900">
        <div className="flex items-center gap-2">
          {(['phoenix', 'celeste'] as const).map((charId) => (
            <button
              key={charId}
              type="button"
              data-testid={`customiser-char-${charId}`}
              onClick={() => handleSelectCharacter(charId)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display font-bold transition-colors cursor-pointer ${
                selectedChar === charId
                  ? charId === 'celeste'
                    ? 'bg-rose-500 text-slate-950'
                    : 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              {charId === 'phoenix' ? 'Phoenix Carter' : 'Celeste Morgan'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'presets' as const, label: 'Presets', icon: Sparkles },
            { id: 'clothing' as const, label: 'Clothing', icon: Shirt },
            { id: 'hair' as const, label: 'Hair & Style', icon: Scissors },
            { id: 'accessories' as const, label: 'Accessories & Colors', icon: Palette },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`customiser-tab-${item.id}`}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display font-semibold cursor-pointer transition-colors ${
                  tab === item.id
                    ? 'bg-slate-100 text-slate-950'
                    : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Scrollable Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Live Selection Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
          <div>
            <div className="text-[10px] text-slate-500 uppercase">Upper Garment</div>
            <div className="text-slate-100 font-semibold truncate">{selectedUpperMeta?.label}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase">Lower Garment</div>
            <div className="text-slate-100 font-semibold truncate">{selectedLowerMeta?.label}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase">Footwear</div>
            <div className="text-slate-100 font-semibold truncate">{selectedFootMeta?.label}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase">Hairstyle</div>
            <div className="text-slate-100 font-semibold truncate">{selectedHairMeta?.label}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase">Accessory</div>
            <div className="text-slate-100 font-semibold truncate">{selectedAccMeta?.label}</div>
          </div>
        </div>

        {notice && (
          <div className="px-3 py-2 rounded-lg bg-sky-500/10 border border-sky-500/30 text-xs text-sky-300">
            {notice}
          </div>
        )}

        {/* TAB 1: PRESETS */}
        {tab === 'presets' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {availablePresets.map((preset) => {
                const isSelected = draft.activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`preset-${preset.id}`}
                    onClick={() => applyPresetToDraft(preset)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-slate-800 border-sky-500'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono-tabular text-sky-400 uppercase">
                        {preset.category}
                      </div>
                      <div className="font-display font-bold text-sm text-white truncate">
                        {preset.name}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className="w-4 h-4 rounded-full border border-white/25"
                        style={{
                          backgroundColor: `#${preset.profile.upperColorHex
                            .toString(16)
                            .padStart(6, '0')}`,
                        }}
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-white/25"
                        style={{
                          backgroundColor: `#${preset.profile.lowerColorHex
                            .toString(16)
                            .padStart(6, '0')}`,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Save Custom Preset */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={presetNameInput}
                onChange={(e) => setPresetNameInput(e.target.value)}
                placeholder="Name your current custom look..."
                maxLength={32}
                data-testid="custom-preset-name-input"
                className="flex-1 min-w-[180px] px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                data-testid="save-custom-preset-btn"
                onClick={handleSavePreset}
                disabled={!presetNameInput.trim()}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-display font-bold text-xs cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save New Preset
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: CLOTHING */}
        {tab === 'clothing' && (
          <div className="space-y-4">
            <div>
              <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold mb-2">
                Upper Body Garments ({UPPER_GARMENT_CATALOG.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {UPPER_GARMENT_CATALOG.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    data-testid={`upper-${u.id}`}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        activePresetId: 'custom_mix',
                        upperStyle: u.id,
                      }))
                    }
                    className={`p-2.5 rounded-lg border text-left text-xs cursor-pointer ${
                      draft.upperStyle === u.id
                        ? 'bg-sky-500/20 border-sky-400 text-white'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-600 text-slate-300'
                    }`}
                  >
                    <div className="font-semibold">{u.label}</div>
                    <div className="text-[10px] text-slate-400 capitalize">{u.category}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold mb-2">
                Trousers &amp; Lower Garments ({LOWER_GARMENT_CATALOG.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {LOWER_GARMENT_CATALOG.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    data-testid={`lower-${l.id}`}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        activePresetId: 'custom_mix',
                        lowerStyle: l.id,
                      }))
                    }
                    className={`p-2.5 rounded-lg border text-left text-xs cursor-pointer ${
                      draft.lowerStyle === l.id
                        ? 'bg-sky-500/20 border-sky-400 text-white'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-600 text-slate-300'
                    }`}
                  >
                    <div className="font-semibold">{l.label}</div>
                    <div className="text-[10px] text-slate-400 capitalize">{l.category}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold mb-2">
                Footwear ({FOOTWEAR_CATALOG.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {FOOTWEAR_CATALOG.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    data-testid={`footwear-${f.id}`}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        activePresetId: 'custom_mix',
                        footwearStyle: f.id,
                      }))
                    }
                    className={`p-2.5 rounded-lg border text-left text-xs cursor-pointer ${
                      draft.footwearStyle === f.id
                        ? 'bg-sky-500/20 border-sky-400 text-white'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-600 text-slate-300'
                    }`}
                  >
                    <div className="font-semibold">{f.label}</div>
                    <div className="text-[10px] text-slate-400 capitalize">{f.category}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: HAIR & STYLE */}
        {tab === 'hair' && (
          <div className="space-y-4">
            <div>
              <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold mb-2">
                Hairstyle Library ({EXTENDED_HAIR_STYLE_LIBRARY.length} Styles · Wind Physics
                Enabled)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {EXTENDED_HAIR_STYLE_LIBRARY.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    data-testid={`hair-${h.id}`}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        activePresetId: 'custom_mix',
                        hairStyle: h.id,
                      }))
                    }
                    className={`p-2.5 rounded-lg border text-left text-xs cursor-pointer ${
                      draft.hairStyle === h.id
                        ? 'bg-sky-500/20 border-sky-400 text-white'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-600 text-slate-300'
                    }`}
                  >
                    <div className="font-semibold">{h.label}</div>
                    <div className="text-[10px] text-slate-400 capitalize">
                      {h.lengthClass} · {h.textureClass}
                      {h.hasDynamicSecondaryTail ? ' · Dynamic Sway' : ''}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold mb-2">
                Natural Hair Color Palette
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {NATURAL_HAIR_PALETTE_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    data-testid={`haircolor-${c.id}`}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        activePresetId: 'custom_mix',
                        hairColorHex: c.hex,
                      }))
                    }
                    className={`p-2 rounded-lg border flex items-center gap-2 text-xs cursor-pointer ${
                      draft.hairColorHex === c.hex
                        ? 'bg-slate-800 border-sky-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-white/25 shrink-0"
                      style={{ backgroundColor: `#${c.hex.toString(16).padStart(6, '0')}` }}
                    />
                    <span className="truncate">{c.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ACCESSORIES & COLORS */}
        {tab === 'accessories' && (
          <div className="space-y-4">
            <div>
              <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold mb-2">
                Bone-Attached Accessories ({ACCESSORY_CATALOG.length})
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ACCESSORY_CATALOG.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    data-testid={`acc-${acc.id}`}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        activePresetId: 'custom_mix',
                        accessory: acc.id,
                      }))
                    }
                    className={`p-2 rounded-lg border text-left text-xs cursor-pointer ${
                      draft.accessory === acc.id
                        ? 'bg-sky-500/20 border-sky-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="font-semibold truncate">{acc.label}</div>
                    <div className="text-[10px] text-slate-400 capitalize">{acc.slot}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold mb-2">
                  Primary Top / Jacket Color
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {CLOTHING_COLOR_SWATCHES.map((sw) => (
                    <button
                      key={`up-${sw.hex}`}
                      type="button"
                      title={sw.label}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          activePresetId: 'custom_mix',
                          upperColorHex: sw.hex,
                        }))
                      }
                      className={`h-8 rounded-lg border cursor-pointer ${
                        draft.upperColorHex === sw.hex
                          ? 'border-sky-400 ring-2 ring-sky-400/50'
                          : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: `#${sw.hex.toString(16).padStart(6, '0')}` }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold mb-2">
                  Trousers / Skirt Color
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {CLOTHING_COLOR_SWATCHES.map((sw) => (
                    <button
                      key={`lo-${sw.hex}`}
                      type="button"
                      title={sw.label}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          activePresetId: 'custom_mix',
                          lowerColorHex: sw.hex,
                        }))
                      }
                      className={`h-8 rounded-lg border cursor-pointer ${
                        draft.lowerColorHex === sw.hex
                          ? 'border-sky-400 ring-2 ring-sky-400/50'
                          : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: `#${sw.hex.toString(16).padStart(6, '0')}` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/70 flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          data-testid="customiser-reset-btn"
          onClick={handleResetSignature}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-display font-semibold text-slate-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Signature Look
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="customiser-cancel-btn"
            onClick={handleCancel}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-display font-semibold text-slate-200 cursor-pointer"
          >
            Cancel &amp; Close
          </button>
          <button
            type="button"
            data-testid="customiser-apply-btn"
            onClick={handleApplyAndClose}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-display font-bold cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Apply Look
          </button>
        </div>
      </div>
    </div>
  );
};
