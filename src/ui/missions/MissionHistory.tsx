import React, { useMemo, useState } from 'react';
import { useGameStore } from '../../stores/useGameStore';
import {
  MissionHistoryFilter,
  filterMissionHistory,
} from '../../game/missions/missionHistory';

const FILTER_OPTIONS: Array<{ id: MissionHistoryFilter; label: string }> = [
  { id: 'all', label: 'All Objectives' },
  { id: 'phoenix', label: 'Phoenix Carter' },
  { id: 'celeste', label: 'Celeste Morgan' },
  { id: 'duo', label: 'Joint Missions' },
];

export const MissionHistory: React.FC = () => {
  const missionHistory = useGameStore((s) => s.missionHistory);
  const [characterFilter, setCharacterFilter] = useState<MissionHistoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const counts = useMemo(() => {
    let phoenix = 0;
    let celeste = 0;
    let duo = 0;
    for (const entry of missionHistory) {
      if (entry.characterName === 'Phoenix Carter') phoenix += 1;
      else if (entry.characterName === 'Celeste Morgan') celeste += 1;
      else duo += 1;
    }
    return { total: missionHistory.length, phoenix, celeste, duo };
  }, [missionHistory]);

  const filteredEntries = useMemo(
    () => filterMissionHistory(missionHistory, characterFilter, searchQuery),
    [missionHistory, characterFilter, searchQuery]
  );

  const hasActiveFilters = characterFilter !== 'all' || searchQuery.trim().length > 0;

  return (
    <section
      className="mt-4 flex flex-col gap-4"
      aria-label="Completed Mission History"
      data-testid="mission-history-panel"
    >
      {/* Summary Metrics Strip (Tabular Numerals, Unboxed Metadata) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
        <div>
          <div className="text-xs text-slate-400">Completed Objectives</div>
          <div
            className="font-mono-tabular text-xl font-bold text-white mt-0.5"
            data-testid="mission-history-total-count"
          >
            {counts.total}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400">Phoenix Carter</div>
          <div className="font-mono-tabular text-xl font-bold text-sky-400 mt-0.5">
            {counts.phoenix}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400">Celeste Morgan</div>
          <div className="font-mono-tabular text-xl font-bold text-violet-400 mt-0.5">
            {counts.celeste}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400">Phoenix &amp; Celeste</div>
          <div className="font-mono-tabular text-xl font-bold text-amber-300 mt-0.5">
            {counts.duo}
          </div>
        </div>
      </div>

      {/* Filter Segmented Control + Search Input */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-slate-950 border border-slate-800"
          role="group"
          aria-label="Filter mission history by character"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = characterFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`history-filter-${opt.id}`}
                onClick={() => setCharacterFilter(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-display font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-violet-500 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-72">
          <label htmlFor="mission-history-search" className="sr-only">
            Search completed objectives
          </label>
          <input
            id="mission-history-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search objectives, districts..."
            data-testid="mission-history-search"
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 focus:border-sky-400 focus:outline-none text-xs text-slate-100 placeholder:text-slate-500"
          />
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setCharacterFilter('all');
                setSearchQuery('');
              }}
              data-testid="history-clear-filters-btn"
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Completed Objectives List */}
      <div
        className="max-h-[44vh] overflow-y-auto rounded-xl bg-slate-950 border border-slate-800 divide-y divide-slate-800/80"
        data-testid="mission-history-scroll-list"
      >
        {filteredEntries.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-200">
              No completed objectives match your current filter.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Complete story steps or world missions with Phoenix Carter and Celeste Morgan, or clear your search filter.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setCharacterFilter('all');
                  setSearchQuery('');
                }}
                className="mt-4 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs transition-colors cursor-pointer"
              >
                Show All Completed Objectives
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-800/80">
            {filteredEntries.map((entry, idx) => (
              <li
                key={entry.id}
                data-testid={`mission-history-item-${idx}`}
                className="p-4 hover:bg-slate-900/70 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-sm sm:text-base text-white leading-snug">
                      {entry.objectiveTitle}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono-tabular text-slate-400">
                      <span
                        className={
                          entry.characterName === 'Celeste Morgan'
                            ? 'text-violet-300 font-semibold'
                            : entry.characterName === 'Phoenix Carter & Celeste Morgan'
                            ? 'text-amber-300 font-semibold'
                            : 'text-sky-300 font-semibold'
                        }
                      >
                        {entry.characterName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-300">{entry.missionTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.district}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.completedAtLabel}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-0.5 shrink-0 font-mono-tabular text-xs">
                    {entry.rewardCash > 0 && (
                      <span className="text-emerald-400 font-semibold">
                        +${entry.rewardCash.toLocaleString()}
                      </span>
                    )}
                    {entry.rewardReputation > 0 && (
                      <span className="text-slate-400">
                        +{entry.rewardReputation} Rep
                      </span>
                    )}
                  </div>
                </div>

                {entry.summary && (
                  <p className="mt-2 text-xs sm:text-[13px] text-slate-300 leading-relaxed max-w-3xl">
                    {entry.summary}
                  </p>
                )}

                {entry.choiceLabel && (
                  <div className="mt-1.5 text-xs font-mono-tabular text-sky-300">
                    Decision: {entry.choiceLabel}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
