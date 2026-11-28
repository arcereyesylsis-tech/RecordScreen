import React, {useEffect, useRef, useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Film,
  Loader2,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import type {
  ExportFormat,
  ExportQuality,
  ExportScale,
  ExportedVariant,
  RecordingItem,
} from '../types/studio';
import {formatBytes, formatDuration, formatTimestamp} from '../utils/formatters';
import {
  cancelActiveExport,
  estimateConversionTime,
  exportRecording,
  getNativeFormat,
  triggerBlobDownload,
} from '../utils/videoExporter';

interface RecordingsViewProps {
  recordings: RecordingItem[];
  selectedId: string | null;
  onSelectRecording: (id: string) => void;
  onDeleteRecording: (id: string) => void;
  onRenameRecording: (id: string, name: string) => void;
  onSaveExportedVariant: (id: string, cacheKey: string, variant: ExportedVariant) => void;
  onBackToStudio: () => void;
}

const FORMAT_OPTIONS: Array<{
  id: ExportFormat;
  label: string;
  codec: string;
  desc: string;
}> = [
  {id: 'webm', label: 'WebM', codec: 'VP9 / Opus', desc: 'Ligero y rápido'},
  {id: 'mp4', label: 'MP4', codec: 'H.264 / AAC', desc: 'Estándar universal'},
  {id: 'mov', label: 'MOV', codec: 'QuickTime H.264', desc: 'Edición y macOS'},
  {id: 'mkv', label: 'MKV', codec: 'Matroska', desc: 'Contenedor flexible'},
  {id: 'gif', label: 'GIF', codec: 'Paleta animada', desc: 'Clips cortos en bucle'},
];

export const RecordingsView: React.FC<RecordingsViewProps> = ({
  recordings,
  selectedId,
  onSelectRecording,
  onDeleteRecording,
  onRenameRecording,
  onSaveExportedVariant,
  onBackToStudio,
}) => {
  const selected = recordings.find((r) => r.id === selectedId) || recordings[0] || null;
  const nativeFormat: ExportFormat = selected ? getNativeFormat(selected.mimeType) : 'webm';

  const [format, setFormat] = useState<ExportFormat>(nativeFormat);
  const [quality, setQuality] = useState<ExportQuality>('high');
  const [scale, setScale] = useState<ExportScale>('original');

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState('');
  const [exportElapsedSec, setExportElapsedSec] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const cancelledRef = useRef(false);

  // Default to the native recorded format whenever the active recording changes
  useEffect(() => {
    if (!selected || isExporting) return;
    setFormat(getNativeFormat(selected.mimeType));
    setScale('original');
    setQuality('high');
    setExportError(null);
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Track elapsed conversion seconds while exporting
  useEffect(() => {
    if (!isExporting) {
      setExportElapsedSec(0);
      return;
    }
    const start = Date.now();
    const timer = window.setInterval(() => {
      setExportElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [isExporting]);

  if (recordings.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 bg-[#0B0D12]">
        <div className="max-w-md text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center mx-auto text-zinc-400">
            <Film className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-lg font-semibold text-white">
              Todavía no hay grabaciones
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Graba tu pantalla, ventana o área personalizada desde el escenario. Al detener la
              captura aparecerá aquí lista para descargar al instante o convertirla a otros
              formatos.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToStudio}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer"
          >
            <Video className="w-4 h-4" />
            <span>Ir al escenario de grabación</span>
          </button>
        </div>
      </div>
    );
  }

  const cacheKey = `${format}:${quality}:${scale}`;
  const cachedVariant = selected?.exportedCache[cacheKey];
  const conversionEstimate = selected
    ? estimateConversionTime(selected, format, quality, scale)
    : {required: false, isRemuxOnly: false, text: 'Inmediata (0 s)'};

  // Order format cards so native format appears first
  const orderedFormats = [
    ...FORMAT_OPTIONS.filter((f) => f.id === nativeFormat),
    ...FORMAT_OPTIONS.filter((f) => f.id !== nativeFormat),
  ];

  const handleExport = async () => {
    if (!selected || isExporting) return;
    setExportError(null);
    cancelledRef.current = false;

    if (cachedVariant) {
      triggerBlobDownload(cachedVariant.url, cachedVariant.filename);
      return;
    }

    try {
      setIsExporting(true);
      setExportProgress(0);
      setExportStatus(
        conversionEstimate.required ? 'Preparando conversión...' : 'Descargando grabación...'
      );

      const result = await exportRecording(selected, {
        format,
        quality,
        scale,
        onProgress: setExportProgress,
        onStatus: setExportStatus,
      });

      if (cancelledRef.current) return;

      onSaveExportedVariant(selected.id, cacheKey, {
        url: result.url,
        sizeBytes: result.blob.size,
        filename: result.filename,
      });

      triggerBlobDownload(result.url, result.filename);
    } catch (err) {
      if (cancelledRef.current) return;
      const msg =
        err instanceof Error ? err.message : 'No se pudo completar la conversión del vídeo.';
      setExportError(msg);
    } finally {
      setIsExporting(false);
    }
  };

  const handleCancelExport = () => {
    cancelledRef.current = true;
    cancelActiveExport();
    setIsExporting(false);
    setExportProgress(0);
    setExportStatus('');
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 bg-[#0B0D12] overflow-hidden">
      {/* Left list of recordings */}
      <aside className="w-full lg:w-[340px] shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#10131B] flex flex-col min-h-0">
        <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-white">Clips grabados</h2>
          <span className="text-xs font-mono text-zinc-400 tabular-nums">
            {recordings.length}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
          {recordings.map((rec) => {
            const isActive = selected?.id === rec.id;
            const recFmt = getNativeFormat(rec.mimeType).toUpperCase();
            return (
              <div
                key={rec.id}
                onClick={() => onSelectRecording(rec.id)}
                className={`px-5 py-3.5 cursor-pointer transition-colors flex items-start justify-between gap-3 ${
                  isActive ? 'bg-white/[0.07]' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium text-white truncate">{rec.name}</p>
                  <div className="flex items-center gap-1.5 text-xs text-zinc-400 tabular-nums">
                    <span>{formatDuration(rec.durationMs)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {rec.width}×{rec.height}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{recFmt}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(rec.sizeBytes)}</span>
                  </div>
                  <p className="text-[11px] text-zinc-500">{formatTimestamp(rec.createdAt)}</p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteRecording(rec.id);
                  }}
                  title="Eliminar grabación"
                  className="p-1.5 rounded-md text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Right Preview + Multi-Format Exporter */}
      {selected && (
        <section className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Header & Rename */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 flex-1 min-w-0">
                <input
                  type="text"
                  value={selected.name}
                  onChange={(e) => onRenameRecording(selected.id, e.target.value)}
                  aria-label="Nombre de la grabación"
                  className="w-full max-w-md bg-transparent border-b border-transparent hover:border-white/[0.15] focus:border-rose-500 font-display text-lg font-semibold text-white focus:outline-none py-0.5"
                />
                <div className="flex items-center gap-2 text-xs text-zinc-400 tabular-nums">
                  <span>Duración {formatDuration(selected.durationMs)}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Resolución {selected.width}×{selected.height}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Original {nativeFormat.toUpperCase()} ({formatBytes(selected.sizeBytes)})
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onBackToStudio}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-white/[0.07] hover:bg-white/[0.12] text-zinc-100 border border-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Nueva grabación
              </button>
            </div>

            {/* Video Player */}
            <div className="rounded-xl overflow-hidden bg-black border border-white/[0.09] aspect-video">
              <video
                key={selected.url}
                src={selected.url}
                controls
                playsInline
                className="w-full h-full object-contain"
              />
            </div>

            {/* Export Panel */}
            <div className="border-t border-white/[0.08] pt-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-semibold text-white">
                    Descargar o convertir formato
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Por defecto descarga en {nativeFormat.toUpperCase()} al instante. Opcionalmente
                    puedes convertir a otro formato en tu navegador.
                  </p>
                </div>
              </div>

              {/* Format Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {orderedFormats.map((item) => {
                  const active = format === item.id;
                  const isNative = item.id === nativeFormat;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isExporting}
                      onClick={() => {
                        setFormat(item.id);
                        setExportError(null);
                      }}
                      className={`text-left p-3 rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                        active
                          ? 'bg-white/[0.1] border-rose-500 text-white'
                          : 'bg-[#10131B] border-white/[0.07] text-zinc-300 hover:border-white/[0.16]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="font-display text-sm font-semibold">{item.label}</span>
                        {isNative && (
                          <span className="text-[10px] font-medium text-emerald-400">Original</span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-400 mt-0.5">{item.codec}</div>
                      <div className="text-[11px] text-zinc-500 mt-1 truncate">
                        {isNative ? 'Descarga inmediata' : item.desc}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Quality & Resolution Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Escala de salida</label>
                  <select
                    value={scale}
                    disabled={isExporting}
                    onChange={(e) => setScale(e.target.value as ExportScale)}
                    className="w-full bg-[#10131B] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
                  >
                    <option value="original">
                      Original ({selected.width}×{selected.height})
                    </option>
                    <option value="1080p">Full HD (1080p)</option>
                    <option value="720p">HD (720p)</option>
                    <option value="480p">Compacto (480p)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Compresión / Calidad</label>
                  <select
                    value={quality}
                    disabled={isExporting}
                    onChange={(e) => setQuality(e.target.value as ExportQuality)}
                    className="w-full bg-[#10131B] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
                  >
                    <option value="high">Alta (máxima nitidez)</option>
                    <option value="medium">Equilibrada</option>
                    <option value="compact">Ligera (menor peso)</option>
                  </select>
                </div>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExport}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  {isExporting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span className="tabular-nums">Convirtiendo {exportProgress}%</span>
                    </>
                  ) : cachedVariant ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        Descargar {format.toUpperCase()} ({formatBytes(cachedVariant.sizeBytes)})
                      </span>
                    </>
                  ) : !conversionEstimate.required ? (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Descargar {format.toUpperCase()} directo</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Convertir y descargar {format.toUpperCase()}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Conversion warning & time estimate whenever transcoding is required */}
              {conversionEstimate.required && !cachedVariant && !isExporting && (
                <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 px-4 py-3 flex items-start justify-between gap-4 text-xs">
                  <div className="flex items-start gap-2.5 text-amber-100">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-medium">
                        {conversionEstimate.isRemuxOnly
                          ? 'Este formato reempaquetará la grabación en tu navegador.'
                          : 'Este formato o ajuste requiere convertir el vídeo localmente en tu navegador.'}
                      </p>
                      <p className="text-amber-200/80 leading-relaxed">
                        La conversión se ejecuta dentro de esta pestaña sin subir tu vídeo a internet.{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setFormat(nativeFormat);
                            setScale('original');
                            setQuality('high');
                          }}
                          className="underline text-amber-100 hover:text-white font-medium cursor-pointer"
                        >
                          Usar {nativeFormat.toUpperCase()} original
                        </button>{' '}
                        para descargarlo al instante sin esperas.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-amber-200 font-mono whitespace-nowrap shrink-0 tabular-nums pt-0.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>{conversionEstimate.text}</span>
                  </div>
                </div>
              )}

              {isExporting && (
                <div className="rounded-lg bg-[#10131B] border border-white/[0.08] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-zinc-200">{exportStatus}</span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-zinc-400 tabular-nums">
                        {exportElapsedSec}s / {conversionEstimate.text}
                      </span>
                      <span className="font-mono font-semibold text-white tabular-nums">
                        {exportProgress}%
                      </span>
                      <button
                        type="button"
                        onClick={handleCancelExport}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 hover:text-white transition-colors cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        <span>Cancelar</span>
                      </button>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                    <div
                      className="h-full bg-rose-500 transition-[width] duration-150"
                      style={{width: `${exportProgress}%`}}
                    />
                  </div>
                </div>
              )}

              {exportError && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3.5 py-2.5">
                  {exportError}
                </p>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
