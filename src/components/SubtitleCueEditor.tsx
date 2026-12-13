import React, {useRef} from 'react';
import {Download, Plus, Scissors, Trash2, Upload} from 'lucide-react';
import type {SubtitleCue} from '../types/studio';
import {cuesToSrt, parseSrtToCues} from '../utils/subtitleRenderer';

interface SubtitleCueEditorProps {
  cues: SubtitleCue[];
  currentTimeMs: number;
  durationMs: number;
  onChangeCues: (next: SubtitleCue[]) => void;
  onSeekTo: (ms: number) => void;
}

function msToSecInput(ms: number): string {
  return (ms / 1000).toFixed(2);
}

export const SubtitleCueEditor: React.FC<SubtitleCueEditorProps> = ({
  cues,
  currentTimeMs,
  durationMs,
  onChangeCues,
  onSeekTo,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sortedCues = cues.slice().sort((a, b) => a.startMs - b.startMs);

  const updateCue = (id: string, patch: Partial<SubtitleCue>) => {
    onChangeCues(
      cues.map((c) => {
        if (c.id !== id) return c;
        const next = {...c, ...patch};
        if (next.endMs <= next.startMs + 200) {
          next.endMs = next.startMs + 200;
        }
        return next;
      })
    );
  };

  const addCueAtPlayhead = () => {
    const startMs = Math.max(0, Math.round(currentTimeMs));
    const endMs = Math.min(
      Math.max(durationMs, startMs + 2500),
      startMs + 2500
    );
    const newCue: SubtitleCue = {
      id: `cue_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      startMs,
      endMs,
      text: 'Nuevo subtítulo',
    };
    onChangeCues([...cues, newCue].sort((a, b) => a.startMs - b.startMs));
  };

  const splitCue = (cue: SubtitleCue) => {
    const words = cue.text.trim().split(/\s+/).filter(Boolean);
    if (words.length < 2) return;
    const midWord = Math.ceil(words.length / 2);
    const firstText = words.slice(0, midWord).join(' ');
    const secondText = words.slice(midWord).join(' ');
    const midMs = Math.round((cue.startMs + cue.endMs) / 2);

    const first: SubtitleCue = {
      ...cue,
      endMs: Math.max(cue.startMs + 250, midMs),
      text: firstText,
    };
    const second: SubtitleCue = {
      id: `cue_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      startMs: Math.max(cue.startMs + 250, midMs),
      endMs: Math.max(cue.startMs + 550, cue.endMs),
      text: secondText,
    };

    onChangeCues(
      cues
        .flatMap((c) => (c.id === cue.id ? [first, second] : [c]))
        .sort((a, b) => a.startMs - b.startMs)
    );
  };

  const deleteCue = (id: string) => {
    onChangeCues(cues.filter((c) => c.id !== id));
  };

  const handleDownloadSrt = () => {
    const srt = cuesToSrt(sortedCues);
    const blob = new Blob([srt], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'subtitulos.srt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportSrt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseSrtToCues(text);
    if (parsed.length > 0) {
      onChangeCues(parsed);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-zinc-400">
          Edita el texto o los tiempos antes de exportarlos incrustados en el vídeo.
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".srt,.vtt,.txt"
            onChange={handleImportSrt}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white/[0.06] hover:bg-white/[0.11] text-zinc-200 border border-white/[0.08] transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Importar SRT</span>
          </button>

          {sortedCues.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadSrt}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white/[0.06] hover:bg-white/[0.11] text-zinc-200 border border-white/[0.08] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Guardar SRT</span>
            </button>
          )}

          <button
            type="button"
            onClick={addCueAtPlayhead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Añadir en {msToSecInput(currentTimeMs)}s</span>
          </button>
        </div>
      </div>

      {sortedCues.length === 0 ? (
        <div className="rounded-lg border border-white/[0.07] bg-[#10131B] p-6 text-center space-y-2">
          <p className="text-sm text-zinc-300 font-medium">
            No se capturaron subtítulos durante esta grabación
          </p>
          <p className="text-xs text-zinc-400">
            Puedes añadir subtítulos manualmente en el punto actual del reproductor o importar un
            archivo .srt.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-lg overflow-hidden bg-[#10131B]">
          {sortedCues.map((cue, idx) => {
            const isCurrent =
              currentTimeMs >= cue.startMs && currentTimeMs <= cue.endMs;
            return (
              <div
                key={cue.id}
                className={`p-3 flex flex-col sm:flex-row sm:items-center gap-3 transition-colors ${
                  isCurrent ? 'bg-rose-500/[0.08]' : 'hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSeekTo(cue.startMs)}
                    title="Saltar a este momento"
                    className="w-7 text-left text-[11px] font-mono text-zinc-400 hover:text-white tabular-nums cursor-pointer"
                  >
                    #{idx + 1}
                  </button>

                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      value={msToSecInput(cue.startMs)}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) * 1000);
                        if (Number.isFinite(val)) updateCue(cue.id, {startMs: Math.round(val)});
                      }}
                      aria-label="Inicio en segundos"
                      className="w-16 bg-[#090B10] border border-white/[0.08] rounded px-1.5 py-1 text-xs font-mono text-zinc-200 tabular-nums focus:outline-none focus:border-rose-500"
                    />
                    <span className="text-xs text-zinc-500">→</span>
                    <input
                      type="number"
                      step={0.1}
                      min={0.2}
                      value={msToSecInput(cue.endMs)}
                      onChange={(e) => {
                        const val = Math.max(200, Number(e.target.value) * 1000);
                        if (Number.isFinite(val)) updateCue(cue.id, {endMs: Math.round(val)});
                      }}
                      aria-label="Fin en segundos"
                      className="w-16 bg-[#090B10] border border-white/[0.08] rounded px-1.5 py-1 text-xs font-mono text-zinc-200 tabular-nums focus:outline-none focus:border-rose-500"
                    />
                    <span className="text-[11px] text-zinc-500">s</span>
                  </div>
                </div>

                <input
                  type="text"
                  value={cue.text}
                  onFocus={() => onSeekTo(cue.startMs)}
                  onChange={(e) => updateCue(cue.id, {text: e.target.value})}
                  aria-label={`Texto del subtítulo ${idx + 1}`}
                  className="flex-1 min-w-0 bg-[#090B10] border border-white/[0.08] rounded-md px-3 py-1.5 text-sm text-white focus:outline-none focus:border-rose-500"
                />

                <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => splitCue(cue)}
                    disabled={cue.text.trim().split(/\s+/).length < 2}
                    title="Dividir subtítulo en dos"
                    className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.08] disabled:opacity-30 transition-colors cursor-pointer"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCue(cue.id)}
                    title="Eliminar subtítulo"
                    className="p-1.5 rounded text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
