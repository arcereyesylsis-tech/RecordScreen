import React from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Italic,
  RotateCcw,
} from 'lucide-react';
import type {
  SubtitleAnimation,
  SubtitleBackgroundMode,
  SubtitlePositionPreset,
  SubtitleStyleConfig,
} from '../types/studio';
import {
  DEFAULT_SUBTITLE_STYLE,
  SUBTITLE_FONT_OPTIONS,
  SUBTITLE_STYLE_PRESETS,
} from '../utils/subtitleRenderer';

interface SubtitleStylePanelProps {
  styleConfig: SubtitleStyleConfig;
  onChange: (patch: Partial<SubtitleStyleConfig>) => void;
  compact?: boolean;
}

const ANIMATION_OPTIONS: Array<{id: SubtitleAnimation; label: string}> = [
  {id: 'none', label: 'Sin animación'},
  {id: 'pop', label: 'Pop / Rebote'},
  {id: 'fade', label: 'Desvanecer'},
  {id: 'slide-up', label: 'Subida suave'},
  {id: 'karaoke', label: 'Karaoke'},
  {id: 'typewriter', label: 'Máquina escribir'},
  {id: 'blur-in', label: 'Enfoque / Blur'},
];

const BG_MODES: Array<{id: SubtitleBackgroundMode; label: string}> = [
  {id: 'none', label: 'Sin fondo'},
  {id: 'box', label: 'Caja'},
  {id: 'pill', label: 'Píldora'},
  {id: 'word-highlight', label: 'Resaltar palabra'},
];

export const SubtitleStylePanel: React.FC<SubtitleStylePanelProps> = ({
  styleConfig,
  onChange,
  compact = false,
}) => {
  return (
    <div className={compact ? 'grid grid-cols-1 md:grid-cols-2 gap-6' : 'space-y-5'}>
      {/* Column 1 / Top: Presets, Position, Typography */}
      <div className="space-y-5">
        {/* Quick Presets */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-200">Estilos rápidos</span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...DEFAULT_SUBTITLE_STYLE,
                  enabled: styleConfig.enabled,
                  language: styleConfig.language,
                  showLivePreview: styleConfig.showLivePreview,
                })
              }
              className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Restablecer</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SUBTITLE_STYLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(preset.patch)}
                className="px-2.5 py-1.5 rounded-md text-[11px] font-medium bg-white/[0.05] hover:bg-white/[0.11] text-zinc-200 border border-white/[0.07] transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Position & Alignment */}
        <div className="pt-4 border-t border-white/[0.07] space-y-3">
          <span className="text-xs font-medium text-zinc-200 block">Posición y alineación</span>
          <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#090B10] border border-white/[0.06]">
            {(
              [
                {id: 'bottom', label: 'Abajo'},
                {id: 'middle', label: 'Centro'},
                {id: 'top', label: 'Arriba'},
                {id: 'custom', label: 'Libre'},
              ] as Array<{id: SubtitlePositionPreset; label: string}>
            ).map((pos) => (
              <button
                key={pos.id}
                type="button"
                onClick={() => {
                  const defaultY =
                    pos.id === 'top' ? 0.12 : pos.id === 'middle' ? 0.5 : 0.87;
                  onChange({
                    positionPreset: pos.id,
                    ...(pos.id !== 'custom' ? {posX: 0.5, posY: defaultY} : {}),
                  });
                }}
                className={`py-1.5 px-2 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  styleConfig.positionPreset === pos.id
                    ? 'bg-white/[0.12] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>

          {styleConfig.positionPreset === 'custom' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Posición X</span>
                  <span className="font-mono tabular-nums text-zinc-200">
                    {Math.round(styleConfig.posX * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.9}
                  step={0.01}
                  value={styleConfig.posX}
                  onChange={(e) => onChange({posX: Number(e.target.value)})}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Posición Y</span>
                  <span className="font-mono tabular-nums text-zinc-200">
                    {Math.round(styleConfig.posY * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.08}
                  max={0.92}
                  step={0.01}
                  value={styleConfig.posY}
                  onChange={(e) => onChange({posY: Number(e.target.value)})}
                  className="w-full studio-slider"
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#090B10] border border-white/[0.06]">
              {(
                [
                  {id: 'left', icon: AlignLeft, label: 'Izquierda'},
                  {id: 'center', icon: AlignCenter, label: 'Centro'},
                  {id: 'right', icon: AlignRight, label: 'Derecha'},
                ] as const
              ).map((al) => {
                const Icon = al.icon;
                return (
                  <button
                    key={al.id}
                    type="button"
                    title={al.label}
                    onClick={() => onChange({textAlign: al.id})}
                    className={`p-1.5 rounded transition-colors cursor-pointer ${
                      styleConfig.textAlign === al.id
                        ? 'bg-white/[0.14] text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>

            <div className="flex-1">
              <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                <span>Ancho máximo</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {styleConfig.maxWidthPct}%
                </span>
              </div>
              <input
                type="range"
                min={40}
                max={94}
                step={2}
                value={styleConfig.maxWidthPct}
                onChange={(e) => onChange({maxWidthPct: Number(e.target.value)})}
                className="w-full studio-slider"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span>Máximo de filas</span>
              <span className="font-mono tabular-nums text-zinc-200">
                {styleConfig.maxLines} {styleConfig.maxLines === 1 ? 'fila' : 'filas'}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-[#090B10] border border-white/[0.06]">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onChange({maxLines: n})}
                  className={`py-1 rounded-md text-[11px] font-mono font-medium transition-colors cursor-pointer ${
                    styleConfig.maxLines === n
                      ? 'bg-white/[0.14] text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Typography */}
        <div className="pt-4 border-t border-white/[0.07] space-y-3">
          <span className="text-xs font-medium text-zinc-200 block">Fuente y tamaño</span>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={styleConfig.fontFamily}
              onChange={(e) => onChange({fontFamily: e.target.value})}
              aria-label="Familia tipográfica"
              className="bg-[#090B10] border border-white/[0.08] rounded-lg px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500 cursor-pointer"
            >
              {SUBTITLE_FONT_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>

            <select
              value={styleConfig.fontWeight}
              onChange={(e) =>
                onChange({fontWeight: e.target.value as SubtitleStyleConfig['fontWeight']})
              }
              aria-label="Grosor de fuente"
              className="bg-[#090B10] border border-white/[0.08] rounded-lg px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500 cursor-pointer"
            >
              <option value="400">Regular (400)</option>
              <option value="600">SemiBold (600)</option>
              <option value="700">Negrita (700)</option>
              <option value="800">ExtraBold (800)</option>
              <option value="900">Black (900)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                <span>Tamaño</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {styleConfig.fontSize} px
                </span>
              </div>
              <input
                type="range"
                min={22}
                max={92}
                step={2}
                value={styleConfig.fontSize}
                onChange={(e) => onChange({fontSize: Number(e.target.value)})}
                className="w-full studio-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                <span>Espaciado letras</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {styleConfig.letterSpacing} px
                </span>
              </div>
              <input
                type="range"
                min={-2}
                max={10}
                step={0.5}
                value={styleConfig.letterSpacing}
                onChange={(e) => onChange({letterSpacing: Number(e.target.value)})}
                className="w-full studio-slider"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChange({italic: !styleConfig.italic})}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                styleConfig.italic
                  ? 'bg-white/[0.14] border-white/[0.2] text-white'
                  : 'bg-[#090B10] border-white/[0.06] text-zinc-400 hover:text-white'
              }`}
            >
              <Italic className="w-3.5 h-3.5" />
              <span>Cursiva</span>
            </button>
            <button
              type="button"
              onClick={() => onChange({uppercase: !styleConfig.uppercase})}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                styleConfig.uppercase
                  ? 'bg-white/[0.14] border-white/[0.2] text-white'
                  : 'bg-[#090B10] border-white/[0.06] text-zinc-400 hover:text-white'
              }`}
            >
              <span className="font-mono text-[11px]">AA</span>
              <span>Mayúsculas</span>
            </button>
          </div>
        </div>
      </div>

      {/* Column 2 / Bottom: Colors & Gradients, Text Effects, Background & Animation */}
      <div className="space-y-5">
        {/* Color & Gradient */}
        <div className={compact ? 'space-y-3' : 'pt-4 border-t border-white/[0.07] space-y-3'}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-200">Color y degradado</span>
            <div className="flex items-center gap-1 p-0.5 rounded-md bg-[#090B10] border border-white/[0.06]">
              <button
                type="button"
                onClick={() => onChange({fillMode: 'solid'})}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  styleConfig.fillMode === 'solid'
                    ? 'bg-white/[0.12] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Sólido
              </button>
              <button
                type="button"
                onClick={() => onChange({fillMode: 'gradient'})}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  styleConfig.fillMode === 'gradient'
                    ? 'bg-white/[0.12] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Degradado
              </button>
            </div>
          </div>

          {styleConfig.fillMode === 'solid' ? (
            <label className="flex items-center gap-3 cursor-pointer w-fit">
              <span className="text-xs text-zinc-400">Color de texto</span>
              <input
                type="color"
                value={styleConfig.textColor}
                onChange={(e) => onChange({textColor: e.target.value})}
                className="w-8 h-7 rounded bg-transparent border border-white/[0.15] cursor-pointer"
              />
              <span className="text-xs font-mono text-zinc-300 uppercase">
                {styleConfig.textColor}
              </span>
            </label>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="color"
                    value={styleConfig.gradientColor1}
                    onChange={(e) => onChange({gradientColor1: e.target.value})}
                    className="w-7 h-6 rounded bg-transparent border border-white/[0.15] cursor-pointer"
                  />
                  <span>Inicio</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="color"
                    value={styleConfig.gradientColor2}
                    onChange={(e) => onChange({gradientColor2: e.target.value})}
                    className="w-7 h-6 rounded bg-transparent border border-white/[0.15] cursor-pointer"
                  />
                  <span>Fin</span>
                </label>
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Ángulo degradado</span>
                  <span className="font-mono tabular-nums text-zinc-200">
                    {styleConfig.gradientAngle}°
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={15}
                  value={styleConfig.gradientAngle}
                  onChange={(e) => onChange({gradientAngle: Number(e.target.value)})}
                  className="w-full studio-slider"
                />
              </div>
            </div>
          )}
        </div>

        {/* Text Effects: Outline, Shadow, 3D */}
        <div className="pt-4 border-t border-white/[0.07] space-y-3.5">
          <span className="text-xs font-medium text-zinc-200 block">Efectos de texto</span>

          {/* Outline */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={styleConfig.outlineEnabled}
                  onChange={(e) => onChange({outlineEnabled: e.target.checked})}
                  className="accent-rose-500"
                />
                <span>Contorno (Outline)</span>
              </label>
              {styleConfig.outlineEnabled && (
                <input
                  type="color"
                  value={styleConfig.outlineColor}
                  onChange={(e) => onChange({outlineColor: e.target.value})}
                  className="w-6 h-5 rounded bg-transparent border border-white/[0.15] cursor-pointer"
                />
              )}
            </div>
            {styleConfig.outlineEnabled && (
              <div className="flex items-center gap-2.5">
                <input
                  type="range"
                  min={1}
                  max={14}
                  step={1}
                  value={styleConfig.outlineWidth}
                  onChange={(e) => onChange({outlineWidth: Number(e.target.value)})}
                  className="flex-1 studio-slider"
                />
                <span className="w-10 text-right text-[11px] font-mono tabular-nums text-zinc-400">
                  {styleConfig.outlineWidth} px
                </span>
              </div>
            )}
          </div>

          {/* Shadow / Glow */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={styleConfig.shadowEnabled}
                  onChange={(e) => onChange({shadowEnabled: e.target.checked})}
                  className="accent-rose-500"
                />
                <span>Sombra / Resplandor</span>
              </label>
              {styleConfig.shadowEnabled && (
                <input
                  type="color"
                  value={
                    styleConfig.shadowColor.startsWith('#')
                      ? styleConfig.shadowColor
                      : '#000000'
                  }
                  onChange={(e) => onChange({shadowColor: e.target.value})}
                  className="w-6 h-5 rounded bg-transparent border border-white/[0.15] cursor-pointer"
                />
              )}
            </div>
            {styleConfig.shadowEnabled && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                    <span>Difuminado</span>
                    <span className="font-mono tabular-nums">{styleConfig.shadowBlur}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    step={1}
                    value={styleConfig.shadowBlur}
                    onChange={(e) => onChange({shadowBlur: Number(e.target.value)})}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                    <span>Distancia Y</span>
                    <span className="font-mono tabular-nums">{styleConfig.shadowOffsetY}</span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={16}
                    step={1}
                    value={styleConfig.shadowOffsetY}
                    onChange={(e) => onChange({shadowOffsetY: Number(e.target.value)})}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 3D Extrusion */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={styleConfig.effect3dEnabled}
                  onChange={(e) => onChange({effect3dEnabled: e.target.checked})}
                  className="accent-rose-500"
                />
                <span>Extrusión 3D</span>
              </label>
              {styleConfig.effect3dEnabled && (
                <input
                  type="color"
                  value={styleConfig.effect3dColor}
                  onChange={(e) => onChange({effect3dColor: e.target.value})}
                  className="w-6 h-5 rounded bg-transparent border border-white/[0.15] cursor-pointer"
                />
              )}
            </div>
            {styleConfig.effect3dEnabled && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                    <span>Profundidad</span>
                    <span className="font-mono tabular-nums">{styleConfig.effect3dDepth} px</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={16}
                    step={1}
                    value={styleConfig.effect3dDepth}
                    onChange={(e) => onChange({effect3dDepth: Number(e.target.value)})}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                    <span>Ángulo 3D</span>
                    <span className="font-mono tabular-nums">{styleConfig.effect3dAngle}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={15}
                    value={styleConfig.effect3dAngle}
                    onChange={(e) => onChange({effect3dAngle: Number(e.target.value)})}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Highlight / Background Box */}
        <div className="pt-4 border-t border-white/[0.07] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-zinc-200">Fondo y resaltado</span>
            <span className="text-[11px] text-zinc-400 font-mono tabular-nums">
              {styleConfig.backgroundMode === 'none' || styleConfig.backgroundOpacity === 0
                ? 'Transparente 100%'
                : `Opacidad ${Math.round(styleConfig.backgroundOpacity * 100)}%`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {BG_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  if (m.id === 'none') {
                    onChange({backgroundMode: 'none', backgroundOpacity: 0});
                  } else {
                    onChange({
                      backgroundMode: m.id,
                      ...(styleConfig.backgroundOpacity === 0 ? {backgroundOpacity: 0.7} : {}),
                    });
                  }
                }}
                className={`py-1.5 px-2.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  styleConfig.backgroundMode === m.id
                    ? 'bg-white/[0.12] border-rose-500/70 text-white'
                    : 'bg-[#090B10] border-white/[0.06] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {styleConfig.backgroundMode !== 'none' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="color"
                    value={styleConfig.backgroundColor}
                    onChange={(e) => onChange({backgroundColor: e.target.value})}
                    className="w-6 h-5 rounded bg-transparent border border-white/[0.15] cursor-pointer"
                  />
                  <span>Fondo</span>
                </label>

                {(styleConfig.backgroundMode === 'word-highlight' ||
                  styleConfig.animation === 'karaoke') && (
                  <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="color"
                      value={styleConfig.highlightColor}
                      onChange={(e) => onChange({highlightColor: e.target.value})}
                      className="w-6 h-5 rounded bg-transparent border border-white/[0.15] cursor-pointer"
                    />
                    <span>Resaltado</span>
                  </label>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                    <span>Opacidad</span>
                    <span className="font-mono tabular-nums">
                      {Math.round(styleConfig.backgroundOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={styleConfig.backgroundOpacity}
                    onChange={(e) => onChange({backgroundOpacity: Number(e.target.value)})}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                    <span>Relleno</span>
                    <span className="font-mono tabular-nums">
                      {styleConfig.backgroundPadding} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={28}
                    step={2}
                    value={styleConfig.backgroundPadding}
                    onChange={(e) => onChange({backgroundPadding: Number(e.target.value)})}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                    <span>Redondez</span>
                    <span className="font-mono tabular-nums">
                      {styleConfig.backgroundRadius} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={28}
                    step={2}
                    value={styleConfig.backgroundRadius}
                    onChange={(e) => onChange({backgroundRadius: Number(e.target.value)})}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Animation */}
        <div className="pt-4 border-t border-white/[0.07] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-zinc-200">Animación de entrada</span>
            {(styleConfig.animation === 'karaoke' ||
              styleConfig.backgroundMode === 'word-highlight') && (
              <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer">
                <span>Color palabra</span>
                <input
                  type="color"
                  value={styleConfig.highlightColor}
                  onChange={(e) => onChange({highlightColor: e.target.value})}
                  className="w-5 h-4 rounded bg-transparent border border-white/[0.15] cursor-pointer"
                />
              </label>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={styleConfig.animation}
              onChange={(e) =>
                onChange({animation: e.target.value as SubtitleAnimation})
              }
              aria-label="Tipo de animación"
              className="bg-[#090B10] border border-white/[0.08] rounded-lg px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500 cursor-pointer"
            >
              {ANIMATION_OPTIONS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>

            <div className="flex flex-col justify-center">
              <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                <span>Velocidad</span>
                <span className="font-mono tabular-nums">{styleConfig.animationSpeed}×</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.1}
                disabled={styleConfig.animation === 'none'}
                value={styleConfig.animationSpeed}
                onChange={(e) => onChange({animationSpeed: Number(e.target.value)})}
                className="w-full studio-slider disabled:opacity-40"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
