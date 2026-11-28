import React from 'react';
import {Circle, Square} from 'lucide-react';
import type {RecordingState} from '../types/studio';

export type ActiveTab = 'studio' | 'recordings';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  recordingsCount: number;
  recordingState: RecordingState;
  canRecord: boolean;
  onStartOrStop: () => void;
  onOpenShortcuts: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  recordingsCount,
  recordingState,
  canRecord,
  onStartOrStop,
  onOpenShortcuts,
}) => {
  const isRecordingOrPaused = recordingState === 'recording' || recordingState === 'paused';

  return (
    <header className="h-14 shrink-0 border-b border-white/[0.08] bg-[#0B0D12] px-6 flex items-center justify-between gap-8">
      {/* Zone 1: Single text element wordmark */}
      <a
        href="#estudio"
        onClick={(e) => {
          e.preventDefault();
          onSelectTab('studio');
        }}
        className="font-display text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded"
      >
        Estudio Captura
      </a>

      {/* Zone 2: Clean single-line text navigation links */}
      <nav className="flex items-center gap-7 text-sm font-medium">
        <button
          type="button"
          onClick={() => onSelectTab('studio')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
            activeTab === 'studio'
              ? 'text-white border-rose-500'
              : 'text-zinc-400 border-transparent hover:text-zinc-100'
          }`}
        >
          Escenario
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('recordings')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 tabular-nums ${
            activeTab === 'recordings'
              ? 'text-white border-rose-500'
              : 'text-zinc-400 border-transparent hover:text-zinc-100'
          }`}
        >
          Grabaciones{recordingsCount > 0 ? ` (${recordingsCount})` : ''}
        </button>

        <button
          type="button"
          onClick={onOpenShortcuts}
          className="py-1 text-zinc-400 hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 border-transparent"
        >
          Atajos y ayuda
        </button>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onStartOrStop}
          disabled={!isRecordingOrPaused && !canRecord}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            isRecordingOrPaused
              ? 'bg-zinc-100 text-zinc-950 hover:bg-white'
              : 'bg-rose-600 text-white hover:bg-rose-500'
          }`}
        >
          {isRecordingOrPaused ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Detener</span>
            </>
          ) : (
            <>
              <Circle className="w-3.5 h-3.5 fill-current" />
              <span>Iniciar grabación</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
