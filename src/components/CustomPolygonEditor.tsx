import React, {useRef, useState} from 'react';
import {Plus, RotateCcw, Trash2} from 'lucide-react';
import type {CameraOverlayConfig, Point2D} from '../types/studio';
import {generateRegularPolygonVertices, POLYGON_PRESETS} from '../utils/maskPaths';

interface CustomPolygonEditorProps {
  config: CameraOverlayConfig;
  onChange: (patch: Partial<CameraOverlayConfig>) => void;
}

export const CustomPolygonEditor: React.FC<CustomPolygonEditorProps> = ({config, onChange}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  const vertices = config.customVertices;

  const updateFromGenerator = (sides: number, rotation: number, innerRadius: number) => {
    onChange({
      polygonSides: sides,
      polygonRotation: rotation,
      polygonInnerRadius: innerRadius,
      customVertices: generateRegularPolygonVertices(sides, rotation, innerRadius),
    });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingIndex === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const nx = Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.02, Math.min(0.98, (e.clientY - rect.top) / rect.height));
    const updated = vertices.map((v, i) =>
      i === draggingIndex ? {x: Number(nx.toFixed(3)), y: Number(ny.toFixed(3))} : v
    );
    onChange({customVertices: updated});
  };

  const handlePointerUp = () => {
    setDraggingIndex(null);
  };

  const addVertex = () => {
    if (vertices.length >= 16) return;
    const idx = Math.min(selectedIndex, vertices.length - 1);
    const nextIdx = (idx + 1) % vertices.length;
    const mid: Point2D = {
      x: Number(((vertices[idx].x + vertices[nextIdx].x) / 2).toFixed(3)),
      y: Number(((vertices[idx].y + vertices[nextIdx].y) / 2).toFixed(3)),
    };
    const next = [...vertices.slice(0, idx + 1), mid, ...vertices.slice(idx + 1)];
    onChange({customVertices: next});
    setSelectedIndex(idx + 1);
  };

  const removeSelectedVertex = () => {
    if (vertices.length <= 3) return;
    const next = vertices.filter((_, i) => i !== selectedIndex);
    onChange({customVertices: next});
    setSelectedIndex(Math.max(0, selectedIndex - 1));
  };

  const pointsAttr = vertices.map((v) => `${v.x * 160},${v.y * 160}`).join(' ');

  return (
    <div className="pt-3 border-t border-white/[0.07] space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-200">Editor de polígono</span>
        <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
          {vertices.length} vértices
        </span>
      </div>

      {/* Presets */}
      <div className="grid grid-cols-3 gap-1.5">
        {POLYGON_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onChange({customVertices: preset.vertices})}
            className="px-2 py-1.5 text-[11px] font-medium text-zinc-300 bg-white/[0.04] hover:bg-white/[0.09] hover:text-white rounded-md border border-white/[0.06] transition-colors truncate cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Interactive SVG Vertex Canvas */}
      <div className="flex items-start gap-3">
        <svg
          ref={svgRef}
          viewBox="0 0 160 160"
          className="w-36 h-36 shrink-0 rounded-lg bg-[#090B10] border border-white/[0.08] touch-none select-none cursor-crosshair"
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          {/* Reference crosshair */}
          <line x1="80" y1="0" x2="80" y2="160" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <line x1="0" y1="80" x2="160" y2="80" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />

          <polygon
            points={pointsAttr}
            fill="rgba(225, 29, 72, 0.18)"
            stroke="#fb7185"
            strokeWidth="1.5"
          />

          {vertices.map((pt, idx) => {
            const cx = pt.x * 160;
            const cy = pt.y * 160;
            const isSelected = idx === selectedIndex;
            return (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={isSelected ? 5.5 : 4.2}
                fill={isSelected ? '#f43f5e' : '#f3f4f6'}
                stroke="#0b0d12"
                strokeWidth="1.5"
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  (e.target as SVGCircleElement).setPointerCapture(e.pointerId);
                  setDraggingIndex(idx);
                  setSelectedIndex(idx);
                }}
              />
            );
          })}
        </svg>

        <div className="flex-1 space-y-2.5 min-w-0">
          <div>
            <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
              <span>Lados</span>
              <span className="font-mono tabular-nums text-zinc-200">{config.polygonSides}</span>
            </div>
            <input
              type="range"
              min={3}
              max={12}
              step={1}
              value={config.polygonSides}
              onChange={(e) =>
                updateFromGenerator(
                  Number(e.target.value),
                  config.polygonRotation,
                  config.polygonInnerRadius
                )
              }
              className="w-full studio-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
              <span>Rotación</span>
              <span className="font-mono tabular-nums text-zinc-200">
                {config.polygonRotation}°
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={360}
              step={5}
              value={config.polygonRotation}
              onChange={(e) =>
                updateFromGenerator(
                  config.polygonSides,
                  Number(e.target.value),
                  config.polygonInnerRadius
                )
              }
              className="w-full studio-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
              <span>Radio interior</span>
              <span className="font-mono tabular-nums text-zinc-200">
                {Math.round(config.polygonInnerRadius * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.3}
              max={1}
              step={0.02}
              value={config.polygonInnerRadius}
              onChange={(e) =>
                updateFromGenerator(
                  config.polygonSides,
                  config.polygonRotation,
                  Number(e.target.value)
                )
              }
              className="w-full studio-slider"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={addVertex}
          disabled={vertices.length >= 16}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 disabled:opacity-40 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Añadir vértice</span>
        </button>
        <button
          type="button"
          onClick={removeSelectedVertex}
          disabled={vertices.length <= 3}
          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 disabled:opacity-40 transition-colors cursor-pointer"
          title="Eliminar vértice seleccionado"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => updateFromGenerator(5, 0, 1)}
          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 transition-colors cursor-pointer"
          title="Restablecer polígono"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
      <p className="text-[11px] text-zinc-500 leading-relaxed">
        Arrastra cualquier punto blanco sobre el recuadro para deformar la máscara libremente.
      </p>
    </div>
  );
};
