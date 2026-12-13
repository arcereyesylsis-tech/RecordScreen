import React, {useState} from 'react';
import {
  AppWindow,
  Camera,
  Captions,
  Crop,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Mic,
  MicOff,
  Monitor,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {MediaDeviceOption} from '../hooks/useMediaDevices';
import type {
  AudioConfig,
  CameraOverlayConfig,
  CaptureMode,
  CropRect,
  MaskShape,
  OutputConfig,
  RecordingState,
  SubtitleStyleConfig,
} from '../types/studio';
import {SUBTITLE_LANGUAGES} from '../utils/subtitleRenderer';
import {CustomPolygonEditor} from './CustomPolygonEditor';
import {SubtitleStylePanel} from './SubtitleStylePanel';

interface ControlSidebarProps {
  captureMode: CaptureMode;
  onChangeCaptureMode: (mode: CaptureMode) => void;
  hasScreenShare: boolean;
  displayCaptureBlocked: boolean;
  screenResolution: {width: number; height: number} | null;
  onRequestScreenShare: (mode?: CaptureMode) => void;
  onStopScreenShare: () => void;
  isEditingCrop: boolean;
  onToggleEditCrop: () => void;
  cropRect: CropRect;
  onApplyCropPreset: (ratio: number | null) => void;
  cameras: MediaDeviceOption[];
  microphones: MediaDeviceOption[];
  onRefreshDevices: () => void;
  cameraConfig: CameraOverlayConfig;
  onChangeCamera: (patch: Partial<CameraOverlayConfig>) => void;
  audioConfig: AudioConfig;
  onChangeAudio: (patch: Partial<AudioConfig>) => void;
  hasSystemAudioTrack: boolean;
  systemLevel: number;
  micLevel: number;
  outputConfig: OutputConfig;
  onChangeOutput: (patch: Partial<OutputConfig>) => void;
  recordingState: RecordingState;
  canvasAspect: number;
  subtitleConfig: SubtitleStyleConfig;
  onChangeSubtitleConfig: (patch: Partial<SubtitleStyleConfig>) => void;
  speechSupported: boolean;
  isDictating: boolean;
  interimTranscript: string;
  speechError: string | null;
  testDictation: boolean;
  onToggleTestDictation: () => void;
}

const SHAPE_OPTIONS: Array<{id: MaskShape; label: string; svg: React.ReactNode}> = [
  {
    id: 'circle',
    label: 'Círculo',
    svg: <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />,
  },
  {
    id: 'square',
    label: 'Cuadrada',
    svg: (
      <rect
        x="4"
        y="4"
        width="16"
        height="16"
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    ),
  },
  {
    id: 'squircle',
    label: 'Squircle',
    svg: (
      <path
        d="M12 3.5C18.2 3.5 20.5 5.8 20.5 12C20.5 18.2 18.2 20.5 12 20.5C5.8 20.5 3.5 18.2 3.5 12C3.5 5.8 5.8 3.5 12 3.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    ),
  },
  {
    id: 'hexagon',
    label: 'Hexágono',
    svg: (
      <polygon
        points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    ),
  },
  {
    id: 'octagon',
    label: 'Octágono',
    svg: (
      <polygon
        points="8.5,3.5 15.5,3.5 20.5,8.5 20.5,15.5 15.5,20.5 8.5,20.5 3.5,15.5 3.5,8.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    ),
  },
  {
    id: 'diamond',
    label: 'Rombo',
    svg: (
      <polygon
        points="12,3 21,12 12,21 3,12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    ),
  },
  {
    id: 'triangle',
    label: 'Triángulo',
    svg: (
      <polygon
        points="12,3.5 20.5,19.5 3.5,19.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    ),
  },
  {
    id: 'star',
    label: 'Estrella',
    svg: (
      <polygon
        points="12,3 14.7,8.7 21,9.5 16.4,13.9 17.6,20.2 12,17.1 6.4,20.2 7.6,13.9 3,9.5 9.3,8.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    ),
  },
  {
    id: 'custom',
    label: 'Polígono',
    svg: (
      <polygon
        points="12,3 19.5,8 17.5,18.5 6.5,19.5 4,9.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeDasharray="2.5 1.5"
      />
    ),
  },
];

const BORDER_COLORS = [
  {label: 'Blanco', value: '#ffffff'},
  {label: 'Carmesí', value: '#f43f5e'},
  {label: 'Cian', value: '#38bdf8'},
  {label: 'Ámbar', value: '#f59e0b'},
  {label: 'Grafito', value: '#18181b'},
];

export const ControlSidebar: React.FC<ControlSidebarProps> = ({
  captureMode,
  onChangeCaptureMode,
  hasScreenShare,
  displayCaptureBlocked,
  screenResolution,
  onRequestScreenShare,
  onStopScreenShare,
  isEditingCrop,
  onToggleEditCrop,
  cropRect,
  onApplyCropPreset,
  cameras,
  microphones,
  onRefreshDevices,
  cameraConfig,
  onChangeCamera,
  audioConfig,
  onChangeAudio,
  hasSystemAudioTrack,
  systemLevel,
  micLevel,
  outputConfig,
  onChangeOutput,
  recordingState,
  canvasAspect,
  subtitleConfig,
  onChangeSubtitleConfig,
  speechSupported,
  isDictating,
  interimTranscript,
  speechError,
  testDictation,
  onToggleTestDictation,
}) => {
  const [sidebarTab, setSidebarTab] = useState<'scene' | 'subtitles'>('scene');
  const isRecordingLocked = recordingState === 'recording' || recordingState === 'paused';

  const snapCameraCorner = (pos: 'tl' | 'tr' | 'bl' | 'br' | 'center') => {
    const marginX = 0.025;
    const marginY = marginX * canvasAspect;
    const w = cameraConfig.widthRatio;
    const h = w * canvasAspect;
    if (pos === 'tl') onChangeCamera({x: marginX, y: marginY});
    else if (pos === 'tr') onChangeCamera({x: Math.max(0, 1 - w - marginX), y: marginY});
    else if (pos === 'bl') onChangeCamera({x: marginX, y: Math.max(0, 1 - h - marginY)});
    else if (pos === 'br')
      onChangeCamera({x: Math.max(0, 1 - w - marginX), y: Math.max(0, 1 - h - marginY)});
    else onChangeCamera({x: Math.max(0, (1 - w) / 2), y: Math.max(0, (1 - h) / 2)});
  };

  return (
    <aside className="w-full lg:w-[340px] shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#10131B] flex flex-col min-h-0">
      {/* Sidebar Panel Switcher */}
      <div className="p-3 border-b border-white/[0.07] shrink-0">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#090B10] border border-white/[0.06]">
          <button
            type="button"
            onClick={() => setSidebarTab('scene')}
            className={`py-1.5 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              sidebarTab === 'scene'
                ? 'bg-white/[0.12] text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Escena y audio
          </button>
          <button
            type="button"
            onClick={() => setSidebarTab('subtitles')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              sidebarTab === 'subtitles'
                ? 'bg-white/[0.12] text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Captions className="w-3.5 h-3.5" />
            <span>Subtítulos</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {sidebarTab === 'scene' ? (
          <div className="divide-y divide-white/[0.07]">
            {/* 1. Captura de pantalla */}
            <section className="p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-white">Fuente de captura</h2>
            {screenResolution && (
              <span className="text-xs font-mono text-zinc-400 tabular-nums">
                {screenResolution.width}×{screenResolution.height}
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#090B10] border border-white/[0.06]">
            {(
              [
                {id: 'screen', label: 'Pantalla', icon: Monitor},
                {id: 'window', label: 'Ventana', icon: AppWindow},
                {id: 'area', label: 'Área', icon: Crop},
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = captureMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isRecordingLocked}
                  onClick={() => onChangeCaptureMode(item.id)}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'bg-white/[0.12] text-white'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isRecordingLocked}
              onClick={() => onRequestScreenShare(captureMode)}
              className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold bg-white/[0.08] hover:bg-white/[0.14] text-white border border-white/[0.08] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40"
            >
              {hasScreenShare
                ? 'Cambiar pantalla o ventana'
                : captureMode === 'window'
                ? 'Elegir ventana a grabar'
                : captureMode === 'area'
                ? 'Elegir fuente y definir área'
                : 'Elegir pantalla a grabar'}
            </button>
            {hasScreenShare && !isRecordingLocked && (
              <button
                type="button"
                onClick={onStopScreenShare}
                className="py-2 px-3 rounded-lg text-xs font-medium text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 border border-white/[0.06] transition-colors whitespace-nowrap cursor-pointer"
              >
                Quitar
              </button>
            )}
          </div>

          {displayCaptureBlocked && (
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 p-3 space-y-2 text-[11px] text-amber-200 leading-relaxed">
              <p>
                La vista previa integrada bloquea la captura de pantalla del navegador. Ábrela en
                una pestaña independiente para elegir pantalla, ventana o área.
              </p>
              <a
                href={typeof window !== 'undefined' ? window.location.href : '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center w-full py-1.5 px-3 rounded-md bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 font-semibold transition-colors"
              >
                Abrir estudio en pestaña nueva
              </a>
            </div>
          )}

          {captureMode === 'area' && (
            <div className="pt-2 space-y-2.5 border-t border-white/[0.06]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-zinc-300">Recorte personalizado</span>
                <button
                  type="button"
                  disabled={!hasScreenShare}
                  onClick={onToggleEditCrop}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 ${
                    isEditingCrop
                      ? 'bg-rose-600 text-white hover:bg-rose-500'
                      : 'bg-white/[0.08] text-zinc-200 hover:bg-white/[0.14]'
                  }`}
                >
                  {isEditingCrop ? 'Aplicar área' : 'Editar marco'}
                </button>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {[
                  {label: 'Libre', ratio: null},
                  {label: '16:9', ratio: 16 / 9},
                  {label: '9:16', ratio: 9 / 16},
                  {label: '4:3', ratio: 4 / 3},
                  {label: '1:1', ratio: 1},
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onApplyCropPreset(preset.ratio)}
                    className="px-2 py-1 rounded text-[11px] font-medium bg-white/[0.05] hover:bg-white/[0.1] text-zinc-300 transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {screenResolution && (
                <p className="text-[11px] font-mono text-zinc-400 tabular-nums">
                  Región: {Math.round(cropRect.width * screenResolution.width)}×
                  {Math.round(cropRect.height * screenResolution.height)} px (X:{' '}
                  {Math.round(cropRect.x * screenResolution.width)}, Y:{' '}
                  {Math.round(cropRect.y * screenResolution.height)})
                </p>
              )}
            </div>
          )}
        </section>

        {/* 2. Cámara y máscara */}
        <section className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-white">Cámara y máscara</h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeCamera({mirror: !cameraConfig.mirror})}
                disabled={!cameraConfig.enabled}
                title="Voltear horizontalmente (espejo)"
                className={`p-1.5 rounded-md border text-xs transition-colors cursor-pointer disabled:opacity-35 ${
                  cameraConfig.mirror && cameraConfig.enabled
                    ? 'bg-white/[0.12] border-white/[0.18] text-white'
                    : 'bg-transparent border-white/[0.06] text-zinc-400 hover:text-white'
                }`}
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeCamera({enabled: !cameraConfig.enabled})}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  cameraConfig.enabled
                    ? 'bg-rose-600/20 text-rose-300 border border-rose-500/40'
                    : 'bg-white/[0.06] text-zinc-300 border border-white/[0.08] hover:bg-white/[0.1]'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{cameraConfig.enabled ? 'Activa' : 'Inactiva'}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              value={cameraConfig.deviceId}
              onChange={(e) => onChangeCamera({deviceId: e.target.value})}
              disabled={!cameraConfig.enabled}
              aria-label="Seleccionar cámara"
              className="flex-1 min-w-0 bg-[#090B10] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500 disabled:opacity-40"
            >
              {cameras.length === 0 ? (
                <option value="">Cámara predeterminada</option>
              ) : (
                cameras.map((cam) => (
                  <option key={cam.deviceId} value={cam.deviceId}>
                    {cam.label}
                  </option>
                ))
              )}
            </select>
            <button
              type="button"
              onClick={onRefreshDevices}
              title="Actualizar lista de dispositivos"
              className="p-2 rounded-lg bg-[#090B10] border border-white/[0.08] text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Shape Mask Selector */}
          <div className="space-y-2">
            <span className="text-xs text-zinc-300 block">Forma de máscara</span>
            <div className="grid grid-cols-3 gap-1.5">
              {SHAPE_OPTIONS.map((shape) => {
                const active = cameraConfig.shape === shape.id;
                return (
                  <button
                    key={shape.id}
                    type="button"
                    onClick={() => onChangeCamera({shape: shape.id})}
                    className={`flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-white/[0.12] border-rose-500/70 text-white'
                        : 'bg-[#090B10] border-white/[0.06] text-zinc-400 hover:text-zinc-200 hover:border-white/[0.14]'
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="w-5 h-5">
                      {shape.svg}
                    </svg>
                    <span className="truncate max-w-full">{shape.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {cameraConfig.shape === 'square' && (
            <div>
              <div className="flex justify-between text-xs text-zinc-400 mb-1.5">
                <span>Redondez de esquinas</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {cameraConfig.cornerRadius}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                step={1}
                value={cameraConfig.cornerRadius}
                onChange={(e) => onChangeCamera({cornerRadius: Number(e.target.value)})}
                className="w-full studio-slider"
              />
            </div>
          )}

          {cameraConfig.shape === 'custom' && (
            <CustomPolygonEditor config={cameraConfig} onChange={onChangeCamera} />
          )}

          {/* Opacity & Scale */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <div className="flex justify-between text-xs text-zinc-400 mb-1.5">
                <span>Opacidad</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {Math.round(cameraConfig.opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.15}
                max={1}
                step={0.01}
                value={cameraConfig.opacity}
                onChange={(e) => onChangeCamera({opacity: Number(e.target.value)})}
                className="w-full studio-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-400 mb-1.5">
                <span>Tamaño</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {Math.round(cameraConfig.widthRatio * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.12}
                max={0.55}
                step={0.01}
                value={cameraConfig.widthRatio}
                onChange={(e) => onChangeCamera({widthRatio: Number(e.target.value)})}
                className="w-full studio-slider"
              />
            </div>
          </div>

          {/* Border */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1">
              <div className="flex justify-between text-xs text-zinc-400 mb-1.5">
                <span>Contorno</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {cameraConfig.borderWidth} px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={1}
                value={cameraConfig.borderWidth}
                onChange={(e) => onChangeCamera({borderWidth: Number(e.target.value)})}
                className="w-full studio-slider"
              />
            </div>

            <div className="flex items-center gap-1.5 pt-4">
              {BORDER_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => onChangeCamera({borderColor: c.value})}
                  title={c.label}
                  className={`w-4 h-4 rounded-full border transition-transform cursor-pointer ${
                    cameraConfig.borderColor === c.value
                      ? 'scale-115 border-rose-400 ring-1 ring-rose-400'
                      : 'border-white/25'
                  }`}
                  style={{backgroundColor: c.value}}
                />
              ))}
            </div>
          </div>

          {/* Quick position snaps */}
          <div className="space-y-1.5">
            <span className="text-[11px] text-zinc-400 block">
              Posición rápida (o arrastra sobre el vídeo)
            </span>
            <div className="grid grid-cols-5 gap-1">
              {(
                [
                  {id: 'tl', label: 'Sup. I'},
                  {id: 'tr', label: 'Sup. D'},
                  {id: 'center', label: 'Centro'},
                  {id: 'bl', label: 'Inf. I'},
                  {id: 'br', label: 'Inf. D'},
                ] as const
              ).map((pos) => (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => snapCameraCorner(pos.id)}
                  className="py-1 px-1.5 rounded text-[11px] font-medium bg-white/[0.04] hover:bg-white/[0.1] text-zinc-300 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {pos.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Audio del equipo y micrófono */}
        <section className="p-5 space-y-4">
          <h2 className="font-display text-sm font-semibold text-white">Fuentes de audio</h2>

          {/* System audio */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-zinc-200">
                {audioConfig.systemEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-zinc-300" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
                )}
                <span>Audio del equipo</span>
              </div>
              <button
                type="button"
                disabled={isRecordingLocked && !hasSystemAudioTrack}
                onClick={() => onChangeAudio({systemEnabled: !audioConfig.systemEnabled})}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  audioConfig.systemEnabled
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                    : 'bg-white/[0.06] text-zinc-400 border border-white/[0.08]'
                }`}
              >
                {audioConfig.systemEnabled ? 'Incluido' : 'Silenciado'}
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.05}
                value={audioConfig.systemGain}
                disabled={!audioConfig.systemEnabled}
                onChange={(e) => onChangeAudio({systemGain: Number(e.target.value)})}
                className="flex-1 studio-slider disabled:opacity-40"
              />
              <span className="w-9 text-right text-[11px] font-mono tabular-nums text-zinc-400">
                {Math.round(audioConfig.systemGain * 100)}%
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-[width] duration-75"
                style={{width: `${Math.round(systemLevel * 100)}%`}}
              />
            </div>

            {hasScreenShare && audioConfig.systemEnabled && !hasSystemAudioTrack && (
              <p className="text-[11px] text-amber-400/90 leading-snug">
                La fuente compartida no incluyó pista de audio. Para capturar sonido del equipo,
                marca «Compartir audio» al elegir pantalla o pestaña.
              </p>
            )}
          </div>

          {/* Microphone */}
          <div className="pt-3 border-t border-white/[0.06] space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-zinc-200">
                {audioConfig.micEnabled ? (
                  <Mic className="w-3.5 h-3.5 text-zinc-300" />
                ) : (
                  <MicOff className="w-3.5 h-3.5 text-zinc-500" />
                )}
                <span>Micrófono</span>
              </div>
              <button
                type="button"
                onClick={() => onChangeAudio({micEnabled: !audioConfig.micEnabled})}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  audioConfig.micEnabled
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                    : 'bg-white/[0.06] text-zinc-400 border border-white/[0.08]'
                }`}
              >
                {audioConfig.micEnabled ? 'Activo' : 'Silenciado'}
              </button>
            </div>

            <select
              value={audioConfig.micDeviceId}
              onChange={(e) => onChangeAudio({micDeviceId: e.target.value})}
              disabled={!audioConfig.micEnabled}
              aria-label="Seleccionar micrófono"
              className="w-full bg-[#090B10] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500 disabled:opacity-40"
            >
              {microphones.length === 0 ? (
                <option value="">Micrófono predeterminado</option>
              ) : (
                microphones.map((mic) => (
                  <option key={mic.deviceId} value={mic.deviceId}>
                    {mic.label}
                  </option>
                ))
              )}
            </select>

            <div className="flex items-center gap-2.5">
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.05}
                value={audioConfig.micGain}
                disabled={!audioConfig.micEnabled}
                onChange={(e) => onChangeAudio({micGain: Number(e.target.value)})}
                className="flex-1 studio-slider disabled:opacity-40"
              />
              <span className="w-9 text-right text-[11px] font-mono tabular-nums text-zinc-400">
                {Math.round(audioConfig.micGain * 100)}%
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full bg-sky-400 transition-[width] duration-75"
                style={{width: `${Math.round(micLevel * 100)}%`}}
              />
            </div>
          </div>

          {/* Output configuration */}
          <div className="pt-3 border-t border-white/[0.06] space-y-2.5">
            <span className="text-xs text-zinc-300 block">Salida de grabación</span>
            <div className="grid grid-cols-3 gap-1.5">
              <select
                value={outputConfig.resolution}
                disabled={isRecordingLocked}
                onChange={(e) =>
                  onChangeOutput({resolution: e.target.value as OutputConfig['resolution']})
                }
                aria-label="Resolución de salida"
                className="bg-[#090B10] border border-white/[0.08] rounded-lg px-2 py-1.5 text-xs text-zinc-200 disabled:opacity-40"
              >
                <option value="source">Original</option>
                <option value="1080p">1080p</option>
                <option value="720p">720p</option>
              </select>

              <select
                value={outputConfig.fps}
                disabled={isRecordingLocked}
                onChange={(e) => onChangeOutput({fps: Number(e.target.value) as 30 | 60})}
                aria-label="Fotogramas por segundo"
                className="bg-[#090B10] border border-white/[0.08] rounded-lg px-2 py-1.5 text-xs text-zinc-200 disabled:opacity-40"
              >
                <option value={30}>30 fps</option>
                <option value={60}>60 fps</option>
              </select>

              <select
                value={outputConfig.countdownSeconds}
                disabled={isRecordingLocked}
                onChange={(e) =>
                  onChangeOutput({countdownSeconds: Number(e.target.value) as 0 | 3})
                }
                aria-label="Cuenta atrás"
                className="bg-[#090B10] border border-white/[0.08] rounded-lg px-2 py-1.5 text-xs text-zinc-200 disabled:opacity-40"
              >
                <option value={0}>Directo</option>
                <option value={3}>3 s</option>
              </select>
            </div>
          </div>
        </section>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.07]">
            {/* Dictation Setup */}
            <section className="p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-white">
                  Dictado por voz
                </h2>
                <button
                  type="button"
                  disabled={isRecordingLocked}
                  onClick={() => onChangeSubtitleConfig({enabled: !subtitleConfig.enabled})}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 ${
                    subtitleConfig.enabled
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                      : 'bg-white/[0.06] text-zinc-400 border border-white/[0.08]'
                  }`}
                >
                  <span>{subtitleConfig.enabled ? 'Activado' : 'Desactivado'}</span>
                </button>
              </div>

              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Transcribe tu voz directamente en Chrome/Chromium sin claves API. Los subtítulos se
                guardan editables y se incrustan solo al exportar.
              </p>

              {!speechSupported && (
                <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 p-2.5 text-[11px] text-amber-200 leading-relaxed">
                  Tu navegador actual no soporta reconocimiento de voz nativo. Usa Google Chrome o
                  Chromium para dictado automático, o añade/edita subtítulos tras grabar.
                </div>
              )}

              {speechSupported && (
                <>
                  <div className="space-y-2">
                    <label className="block text-xs text-zinc-300">Idioma del dictado</label>
                    <select
                      value={subtitleConfig.language}
                      disabled={!subtitleConfig.enabled || isRecordingLocked}
                      onChange={(e) => onChangeSubtitleConfig({language: e.target.value})}
                      aria-label="Idioma del dictado"
                      className="w-full bg-[#090B10] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500 disabled:opacity-40"
                    >
                      {SUBTITLE_LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {!audioConfig.micEnabled && subtitleConfig.enabled && (
                    <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 p-2.5 flex items-center justify-between gap-2 text-[11px] text-amber-200">
                      <span>Activa el micrófono para transcribir tu voz.</span>
                      <button
                        type="button"
                        onClick={() => onChangeAudio({micEnabled: true})}
                        className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 font-semibold shrink-0 cursor-pointer"
                      >
                        Activar
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!subtitleConfig.enabled || !audioConfig.micEnabled || isRecordingLocked}
                      onClick={onToggleTestDictation}
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer disabled:opacity-40 ${
                        testDictation && isDictating
                          ? 'bg-rose-600/20 border-rose-500/50 text-rose-200'
                          : 'bg-white/[0.06] hover:bg-white/[0.1] border-white/[0.08] text-zinc-200'
                      }`}
                    >
                      {testDictation && isDictating ? 'Detener prueba de voz' : 'Probar dictado'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onChangeSubtitleConfig({showLivePreview: !subtitleConfig.showLivePreview})
                      }
                      title="Mostrar vista previa sobre el escenario"
                      className={`inline-flex items-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        subtitleConfig.showLivePreview
                          ? 'bg-white/[0.1] border-white/[0.16] text-white'
                          : 'bg-[#090B10] border-white/[0.06] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {subtitleConfig.showLivePreview ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                      <span>Vista previa</span>
                    </button>
                  </div>

                  {interimTranscript && (
                    <div className="rounded-md bg-[#090B10] border border-white/[0.07] px-3 py-2 text-xs text-zinc-300 italic">
                      «{interimTranscript}»
                    </div>
                  )}

                  {speechError && (
                    <p className="text-[11px] text-rose-400">{speechError}</p>
                  )}
                </>
              )}
            </section>

            {/* Full Visual Style & Effects Configurator */}
            <section className="p-5">
              <SubtitleStylePanel
                styleConfig={subtitleConfig}
                onChange={onChangeSubtitleConfig}
              />
            </section>
          </div>
        )}
      </div>
    </aside>
  );
};
