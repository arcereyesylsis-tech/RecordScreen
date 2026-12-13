import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  AppWindow,
  Check,
  Crop,
  ExternalLink,
  Monitor,
  MonitorUp,
  Pause,
  Play,
  Radio,
  Square,
} from 'lucide-react';
import type {
  CameraOverlayConfig,
  CaptureMode,
  CropRect,
  OutputConfig,
  RecordingState,
  SubtitleStyleConfig,
} from '../types/studio';
import {formatDuration} from '../utils/formatters';
import {getMaskSvgPath, traceCameraMaskPath} from '../utils/maskPaths';
import {renderSubtitleTextToCanvas} from '../utils/subtitleRenderer';

interface StudioStageProps {
  screenStream: MediaStream | null;
  cameraStream: MediaStream | null;
  captureMode: CaptureMode;
  isEditingCrop: boolean;
  onFinishEditCrop: () => void;
  onStartEditCrop: () => void;
  cropRect: CropRect;
  cropAspectRatio: number | null;
  onChangeCropRect: (next: CropRect) => void;
  cameraConfig: CameraOverlayConfig;
  onChangeCamera: (patch: Partial<CameraOverlayConfig>) => void;
  outputConfig: OutputConfig;
  recordingState: RecordingState;
  elapsedMs: number;
  countdownValue: number | null;
  hasSystemAudioTrack: boolean;
  micEnabled: boolean;
  systemAudioEnabled: boolean;
  onRequestScreenShare: (mode?: CaptureMode) => void;
  displayCaptureBlocked: boolean;
  onStartRecording: () => void;
  onPauseRecording: () => void;
  onResumeRecording: () => void;
  onStopRecording: () => void;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  mediaError: string | null;
  onDismissError: () => void;
  onCanvasAspectChange?: (aspect: number) => void;
  subtitleConfig: SubtitleStyleConfig;
  onChangeSubtitleConfig: (patch: Partial<SubtitleStyleConfig>) => void;
  interimTranscript: string;
  lastCueText: string;
  isDictating: boolean;
  subtitleCount: number;
}

type DragMode =
  | {type: 'cam-move'; startClientX: number; startClientY: number; origX: number; origY: number}
  | {
      type: 'cam-resize';
      corner: 'nw' | 'ne' | 'sw' | 'se';
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      origW: number;
    }
  | {type: 'crop-move'; startClientX: number; startClientY: number; orig: CropRect}
  | {
      type: 'crop-resize';
      edge: 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';
      startClientX: number;
      startClientY: number;
      orig: CropRect;
    }
  | {type: 'sub-move'; startClientX: number; startClientY: number; origX: number; origY: number};

export const StudioStage: React.FC<StudioStageProps> = ({
  screenStream,
  cameraStream,
  captureMode,
  isEditingCrop,
  onFinishEditCrop,
  onStartEditCrop,
  cropRect,
  cropAspectRatio,
  onChangeCropRect,
  cameraConfig,
  onChangeCamera,
  outputConfig,
  recordingState,
  elapsedMs,
  countdownValue,
  hasSystemAudioTrack,
  micEnabled,
  systemAudioEnabled,
  onRequestScreenShare,
  displayCaptureBlocked,
  onStartRecording,
  onPauseRecording,
  onResumeRecording,
  onStopRecording,
  canvasRef,
  mediaError,
  onDismissError,
  onCanvasAspectChange,
  subtitleConfig,
  onChangeSubtitleConfig,
  interimTranscript,
  lastCueText,
  isDictating,
  subtitleCount,
}) => {
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const subtitlePreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{width: number; height: number}>({
    width: 960,
    height: 540,
  });
  const [canvasDims, setCanvasDims] = useState<{width: number; height: number}>({
    width: 1920,
    height: 1080,
  });
  const [dragMode, setDragMode] = useState<DragMode | null>(null);
  const [camHovered, setCamHovered] = useState(false);
  const previewStartTimeRef = useRef<number>(performance.now());
  const activePreviewText =
    interimTranscript.trim() ||
    lastCueText.trim() ||
    (recordingState === 'idle' ? 'Vista previa de subtítulos en vivo' : '');

  useEffect(() => {
    previewStartTimeRef.current = performance.now();
  }, [activePreviewText, subtitleConfig.animation, subtitleConfig.animationSpeed]);

  // Measure available stage area for 1:1 exact aspect-fitted canvas box
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      // Account for p-4 / md:p-6 padding inside viewportRef
      const pad = window.innerWidth >= 768 ? 48 : 32;
      setViewportSize({
        width: Math.max(240, rect.width - pad),
        height: Math.max(160, rect.height - pad),
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  useEffect(() => {
    if (canvasDims.height > 0) {
      onCanvasAspectChange?.(canvasDims.width / canvasDims.height);
    }
  }, [canvasDims, onCanvasAspectChange]);

  // Bind streams to hidden video decoders
  useEffect(() => {
    const vid = screenVideoRef.current;
    if (!vid) return;
    vid.srcObject = screenStream;
    if (screenStream) {
      vid.play().catch(() => {});
    }
  }, [screenStream]);

  useEffect(() => {
    const vid = cameraVideoRef.current;
    if (!vid) return;
    vid.srcObject = cameraStream;
    if (cameraStream) {
      vid.play().catch(() => {});
    }
  }, [cameraStream]);

  // Compute target output dimensions
  const computeTargetDimensions = useCallback(() => {
    const sVid = screenVideoRef.current;
    let srcW = 1920;
    let srcH = 1080;

    if (screenStream && sVid && sVid.videoWidth > 0 && sVid.videoHeight > 0) {
      srcW = sVid.videoWidth;
      srcH = sVid.videoHeight;
    }

    let effW = srcW;
    let effH = srcH;

    if (screenStream && captureMode === 'area' && !isEditingCrop) {
      effW = Math.max(160, Math.round(cropRect.width * srcW));
      effH = Math.max(160, Math.round(cropRect.height * srcH));
    }

    if (outputConfig.resolution === '1080p' && effH > 1080) {
      const scale = 1080 / effH;
      effW = Math.round(effW * scale);
      effH = 1080;
    } else if (outputConfig.resolution === '720p' && effH > 720) {
      const scale = 720 / effH;
      effW = Math.round(effW * scale);
      effH = 720;
    }

    // Ensure even dimensions for video encoders (H.264 / VP9)
    const evenW = Math.max(2, Math.round(effW / 2) * 2);
    const evenH = Math.max(2, Math.round(effH / 2) * 2);
    return {width: evenW, height: evenH};
  }, [screenStream, captureMode, isEditingCrop, cropRect, outputConfig.resolution]);

  // Keep latest render parameters in ref so worker/rAF loop never restarts unnecessarily
  const stateRef = useRef({
    screenStream,
    cameraStream,
    captureMode,
    isEditingCrop,
    cropRect,
    cameraConfig,
    computeTargetDimensions,
  });

  stateRef.current = {
    screenStream,
    cameraStream,
    captureMode,
    isEditingCrop,
    cropRect,
    cameraConfig,
    computeTargetDimensions,
  };

  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const {
      screenStream: sStream,
      cameraStream: cStream,
      captureMode: mode,
      isEditingCrop: editingCrop,
      cropRect: crop,
      cameraConfig: camCfg,
      computeTargetDimensions: getDims,
    } = stateRef.current;

    const dims = getDims();
    if (canvas.width !== dims.width || canvas.height !== dims.height) {
      canvas.width = dims.width;
      canvas.height = dims.height;
      setCanvasDims(dims);
    }

    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    const sVid = screenVideoRef.current;
    if (sStream && sVid && sVid.readyState >= 2 && sVid.videoWidth > 0) {
      if (mode === 'area' && !editingCrop) {
        const sx = crop.x * sVid.videoWidth;
        const sy = crop.y * sVid.videoHeight;
        const sw = Math.max(2, crop.width * sVid.videoWidth);
        const sh = Math.max(2, crop.height * sVid.videoHeight);
        ctx.drawImage(sVid, sx, sy, sw, sh, 0, 0, cw, ch);
      } else {
        ctx.drawImage(sVid, 0, 0, cw, ch);
      }
    } else {
      // Studio standby backdrop
      ctx.fillStyle = '#0E1118';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1;
      const step = Math.round(cw / 24);
      for (let gx = step; gx < cw; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, ch);
        ctx.stroke();
      }
      for (let gy = step; gy < ch; gy += step) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(cw, gy);
        ctx.stroke();
      }
    }

    // Draw Camera PiP overlay
    const cVid = cameraVideoRef.current;
    if (camCfg.enabled && cStream && cVid && cVid.readyState >= 2 && cVid.videoWidth > 0 && !editingCrop) {
      const boxW = camCfg.widthRatio * cw;
      const boxH = boxW; // 1:1 geometric mask bounding box
      const boxX = Math.max(0, Math.min(cw - boxW, camCfg.x * cw));
      const boxY = Math.max(0, Math.min(ch - boxH, camCfg.y * ch));

      ctx.save();
      ctx.globalAlpha = Math.max(0.1, Math.min(1, camCfg.opacity));

      traceCameraMaskPath(ctx, boxX, boxY, boxW, boxH, camCfg);

      ctx.save();
      ctx.clip();

      // Center-cover crop webcam feed into square mask box
      const vw = cVid.videoWidth;
      const vh = cVid.videoHeight;
      const scale = Math.max(boxW / vw, boxH / vh);
      const drawW = vw * scale;
      const drawH = vh * scale;
      const drawX = boxX + (boxW - drawW) / 2;
      const drawY = boxY + (boxH - drawH) / 2;

      if (camCfg.mirror) {
        ctx.translate(boxX + boxW / 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(cVid, -(boxW / 2) - (drawW - boxW) / 2, drawY, drawW, drawH);
      } else {
        ctx.drawImage(cVid, drawX, drawY, drawW, drawH);
      }
      ctx.restore();

      if (camCfg.borderWidth > 0) {
        traceCameraMaskPath(ctx, boxX, boxY, boxW, boxH, camCfg);
        ctx.lineWidth = camCfg.borderWidth * (cw / 1280);
        ctx.strokeStyle = camCfg.borderColor;
        ctx.stroke();
      }

      ctx.restore();
    }
  }, [canvasRef]);

  // Frame loop: rAF in foreground + Web Worker interval fallback during background recording
  useEffect(() => {
    let rafId = 0;
    let active = true;

    const loop = () => {
      if (!active) return;
      renderFrame();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    let worker: Worker | null = null;
    if (recordingState === 'recording') {
      const intervalMs = Math.round(1000 / outputConfig.fps);
      const blob = new Blob(
        [
          `let id = setInterval(() => postMessage('tick'), ${intervalMs}); self.onmessage = (e) => { if (e.data === 'stop') clearInterval(id); };`,
        ],
        {type: 'application/javascript'}
      );
      const workerUrl = URL.createObjectURL(blob);
      worker = new Worker(workerUrl);
      worker.onmessage = () => {
        if (document.hidden) {
          renderFrame();
        }
      };
      URL.revokeObjectURL(workerUrl);
    }

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      if (worker) {
        worker.postMessage('stop');
        worker.terminate();
      }
    };
  }, [renderFrame, recordingState, outputConfig.fps]);

  // Global pointer drag handling for camera overlay & custom crop rectangle
  useEffect(() => {
    if (!dragMode) return;

    const handlePointerMove = (e: PointerEvent) => {
      const container = stageBoxRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dx = (e.clientX - dragMode.startClientX) / rect.width;
      const dy = (e.clientY - dragMode.startClientY) / rect.height;

      const camHeightRatio = cameraConfig.widthRatio * (canvasDims.width / canvasDims.height);

      if (dragMode.type === 'cam-move') {
        const maxX = Math.max(0, 1 - cameraConfig.widthRatio);
        const maxY = Math.max(0, 1 - camHeightRatio);
        onChangeCamera({
          x: Math.max(0, Math.min(maxX, dragMode.origX + dx)),
          y: Math.max(0, Math.min(maxY, dragMode.origY + dy)),
        });
      } else if (dragMode.type === 'cam-resize') {
        const aspect = canvasDims.width / canvasDims.height;
        const origH = dragMode.origW * aspect;
        let nextW = dragMode.origW;
        let nextX = dragMode.origX;
        let nextY = dragMode.origY;

        if (dragMode.corner === 'se') {
          nextW = Math.max(0.12, Math.min(0.55, dragMode.origW + dx));
        } else if (dragMode.corner === 'sw') {
          nextW = Math.max(0.12, Math.min(0.55, dragMode.origW - dx));
          nextX = dragMode.origX + (dragMode.origW - nextW);
        } else if (dragMode.corner === 'ne') {
          nextW = Math.max(0.12, Math.min(0.55, dragMode.origW + dx));
          const nextH = nextW * aspect;
          nextY = dragMode.origY + (origH - nextH);
        } else if (dragMode.corner === 'nw') {
          nextW = Math.max(0.12, Math.min(0.55, dragMode.origW - dx));
          const nextH = nextW * aspect;
          nextX = dragMode.origX + (dragMode.origW - nextW);
          nextY = dragMode.origY + (origH - nextH);
        }

        const nextH = nextW * aspect;
        nextX = Math.max(0, Math.min(1 - nextW, nextX));
        nextY = Math.max(0, Math.min(1 - nextH, nextY));
        onChangeCamera({x: nextX, y: nextY, widthRatio: Number(nextW.toFixed(4))});
      } else if (dragMode.type === 'crop-move') {
        const nextX = Math.max(0, Math.min(1 - dragMode.orig.width, dragMode.orig.x + dx));
        const nextY = Math.max(0, Math.min(1 - dragMode.orig.height, dragMode.orig.y + dy));
        onChangeCropRect({...dragMode.orig, x: nextX, y: nextY});
      } else if (dragMode.type === 'crop-resize') {
        const minSize = 0.08;
        let {x, y, width, height} = dragMode.orig;

        if (dragMode.edge.includes('e')) {
          width = Math.max(minSize, Math.min(1 - x, dragMode.orig.width + dx));
        }
        if (dragMode.edge.includes('s')) {
          height = Math.max(minSize, Math.min(1 - y, dragMode.orig.height + dy));
        }
        if (dragMode.edge.includes('w')) {
          const newW = Math.max(minSize, dragMode.orig.width - dx);
          const maxLeft = dragMode.orig.x + dragMode.orig.width - minSize;
          x = Math.max(0, Math.min(maxLeft, dragMode.orig.x + dx));
          width = dragMode.orig.x + dragMode.orig.width - x;
          if (width < minSize) width = newW;
        }
        if (dragMode.edge.includes('n')) {
          const maxTop = dragMode.orig.y + dragMode.orig.height - minSize;
          y = Math.max(0, Math.min(maxTop, dragMode.orig.y + dy));
          height = dragMode.orig.y + dragMode.orig.height - y;
        }

        if (cropAspectRatio && canvasDims.height > 0) {
          const canvasRatio = canvasDims.width / canvasDims.height;
          const targetNormalizedH = (width * canvasRatio) / cropAspectRatio;
          if (y + targetNormalizedH <= 1 && targetNormalizedH >= minSize) {
            height = targetNormalizedH;
          } else {
            const maxH = 1 - y;
            height = maxH;
            width = (height * cropAspectRatio) / canvasRatio;
          }
        }

        onChangeCropRect({
          x: Number(x.toFixed(4)),
          y: Number(y.toFixed(4)),
          width: Number(Math.min(1 - x, width).toFixed(4)),
          height: Number(Math.min(1 - y, height).toFixed(4)),
        });
      } else if (dragMode.type === 'sub-move') {
        onChangeSubtitleConfig({
          positionPreset: 'custom',
          posX: Number(Math.max(0.1, Math.min(0.9, dragMode.origX + dx)).toFixed(3)),
          posY: Number(Math.max(0.08, Math.min(0.92, dragMode.origY + dy)).toFixed(3)),
        });
      }
    };

    const handlePointerUp = () => {
      setDragMode(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [
    dragMode,
    cameraConfig.widthRatio,
    canvasDims,
    cropAspectRatio,
    onChangeCamera,
    onChangeCropRect,
    onChangeSubtitleConfig,
  ]);

  // Animate non-destructive subtitle preview overlay canvas
  useEffect(() => {
    const subCanvas = subtitlePreviewCanvasRef.current;
    if (!subCanvas) return;
    const ctx = subCanvas.getContext('2d');
    if (!ctx) return;

    const showOverlay =
      subtitleConfig.enabled &&
      subtitleConfig.showLivePreview &&
      !isEditingCrop &&
      Boolean(activePreviewText) &&
      (Boolean(screenStream) || Boolean(cameraStream));

    if (!showOverlay) {
      ctx.clearRect(0, 0, subCanvas.width, subCanvas.height);
      return;
    }

    let rafId = 0;
    const drawSubPreview = () => {
      if (subCanvas.width !== canvasDims.width || subCanvas.height !== canvasDims.height) {
        subCanvas.width = canvasDims.width;
        subCanvas.height = canvasDims.height;
      }
      ctx.clearRect(0, 0, subCanvas.width, subCanvas.height);
      const elapsed = performance.now() - previewStartTimeRef.current;
      const cycleDuration = 2800;
      const progress =
        recordingState === 'idle' && !interimTranscript
          ? (elapsed % cycleDuration) / cycleDuration
          : Math.min(0.98, Math.max(0.25, elapsed / 1800));
      const animElapsed =
        recordingState === 'idle' && !interimTranscript
          ? elapsed % cycleDuration
          : elapsed;

      renderSubtitleTextToCanvas(
        ctx,
        activePreviewText,
        subtitleConfig,
        subCanvas.width,
        subCanvas.height,
        progress,
        animElapsed
      );
      rafId = requestAnimationFrame(drawSubPreview);
    };

    rafId = requestAnimationFrame(drawSubPreview);
    return () => cancelAnimationFrame(rafId);
  }, [
    subtitleConfig,
    isEditingCrop,
    activePreviewText,
    screenStream,
    cameraStream,
    canvasDims,
    recordingState,
    interimTranscript,
  ]);

  const camHeightPct =
    cameraConfig.widthRatio * (canvasDims.width / canvasDims.height) * 100;
  const camWidthPct = cameraConfig.widthRatio * 100;
  const camLeftPct =
    Math.max(0, Math.min(1 - cameraConfig.widthRatio, cameraConfig.x)) * 100;
  const camTopPct =
    Math.max(
      0,
      Math.min(1 - cameraConfig.widthRatio * (canvasDims.width / canvasDims.height), cameraConfig.y)
    ) * 100;

  const maskSvgOutline = getMaskSvgPath(100, 100, cameraConfig);

  return (
    <main className="flex-1 flex flex-col min-w-0 bg-[#0B0D12] overflow-hidden">
      {/* Hidden video decoders */}
      <video ref={screenVideoRef} muted playsInline autoPlay className="hidden" />
      <video ref={cameraVideoRef} muted playsInline autoPlay className="hidden" />

      {/* Error banner if device permissions fail */}
      {mediaError && (
        <div className="mx-6 mt-4 px-4 py-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-4 text-xs text-rose-200">
          <span>{mediaError}</span>
          <div className="flex items-center gap-3 shrink-0">
            {displayCaptureBlocked && (
              <a
                href={typeof window !== 'undefined' ? window.location.href : '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-rose-500/25 hover:bg-rose-500/40 text-white font-semibold transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Abrir en pestaña nueva</span>
              </a>
            )}
            <button
              type="button"
              onClick={onDismissError}
              className="text-rose-300 hover:text-white font-medium shrink-0 cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* Center Stage Viewport */}
      <div
        ref={viewportRef}
        className="flex-1 min-h-0 p-4 md:p-6 flex items-center justify-center relative"
      >
        {(() => {
          const fitScale = Math.min(
            viewportSize.width / canvasDims.width,
            viewportSize.height / canvasDims.height
          );
          const stageW = Math.max(240, Math.floor(canvasDims.width * fitScale));
          const stageH = Math.max(135, Math.floor(canvasDims.height * fitScale));
          return (
            <div
              ref={stageBoxRef}
              className="relative rounded-xl overflow-hidden border border-white/[0.09] shadow-2xl studio-stage-grid shrink-0"
              style={{
                width: `${stageW}px`,
                height: `${stageH}px`,
              }}
            >
              <canvas ref={canvasRef} className="w-full h-full block" />
              <canvas
                ref={subtitlePreviewCanvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />
              {subtitleConfig.enabled &&
                subtitleConfig.showLivePreview &&
                subtitleConfig.positionPreset === 'custom' &&
                !isEditingCrop &&
                (Boolean(screenStream) || Boolean(cameraStream)) && (
                  <div
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setDragMode({
                        type: 'sub-move',
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        origX: subtitleConfig.posX,
                        origY: subtitleConfig.posY,
                      });
                    }}
                    style={{
                      left: `${subtitleConfig.posX * 100}%`,
                      top: `${subtitleConfig.posY * 100}%`,
                    }}
                    title="Arrastra para mover la posición de los subtítulos"
                    className="absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded border border-dashed border-rose-400/70 bg-rose-500/10 text-[10px] font-medium text-rose-200 cursor-grab active:cursor-grabbing select-none touch-none"
                  >
                    Mover subtítulos
                  </div>
                )}

            {/* Empty / Standby prompt overlay when no screen is shared yet */}
            {!screenStream && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 pointer-events-none">
                <div className="pointer-events-auto max-w-lg text-center space-y-4 bg-[#10131B]/92 backdrop-blur-md border border-white/[0.08] rounded-xl p-6 shadow-xl">
                  <div className="w-11 h-11 rounded-lg bg-white/[0.06] border border-white/[0.08] flex items-center justify-center mx-auto text-zinc-200">
                    <MonitorUp className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <h1 className="font-display text-lg font-semibold text-white">
                      Elige qué quieres grabar
                    </h1>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Selecciona pantalla completa, una ventana o un área personalizada. La cámara
                      ya puede arrastrarse y redimensionarse sobre el escenario.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => onRequestScreenShare('screen')}
                      className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Monitor className="w-4 h-4 shrink-0" />
                      <span>Pantalla</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestScreenShare('window')}
                      className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold bg-white/[0.09] hover:bg-white/[0.15] text-white border border-white/[0.08] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <AppWindow className="w-4 h-4 shrink-0" />
                      <span>Ventana</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestScreenShare('area')}
                      className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold bg-white/[0.09] hover:bg-white/[0.15] text-white border border-white/[0.08] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Crop className="w-4 h-4 shrink-0" />
                      <span>Área personalizada</span>
                    </button>
                  </div>

                  {displayCaptureBlocked && (
                    <div className="pt-2 border-t border-white/[0.07] space-y-2">
                      <p className="text-[11px] text-amber-300 leading-relaxed">
                        El navegador bloquea la captura de pantalla dentro de este panel integrado.
                        Ábrelo en una pestaña independiente para acceder a todas tus pantallas y
                        ventanas.
                      </p>
                      <a
                        href={typeof window !== 'undefined' ? window.location.href : '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 border border-amber-500/30 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Abrir estudio en pestaña nueva</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Interactive Draggable & Resizable Camera Overlay */}
            {cameraConfig.enabled && cameraStream && !isEditingCrop && (
              <div
                onPointerEnter={() => setCamHovered(true)}
                onPointerLeave={() => setCamHovered(false)}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onChangeCamera({});
                  setDragMode({
                    type: 'cam-move',
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    origX: Math.max(0, Math.min(1 - cameraConfig.widthRatio, cameraConfig.x)),
                    origY: Math.max(
                      0,
                      Math.min(
                        1 - cameraConfig.widthRatio * (canvasDims.width / canvasDims.height),
                        cameraConfig.y
                      )
                    ),
                  });
                }}
                style={{
                  left: `${camLeftPct}%`,
                  top: `${camTopPct}%`,
                  width: `${camWidthPct}%`,
                  height: `${camHeightPct}%`,
                }}
                className={`absolute cursor-grab active:cursor-grabbing select-none touch-none transition-shadow ${
                  camHovered || dragMode?.type.startsWith('cam')
                    ? 'ring-1 ring-rose-400/80 bg-rose-500/[0.04]'
                    : 'ring-1 ring-transparent'
                }`}
              >
                {/* SVG Mask guide outline on hover/drag */}
                {(camHovered || dragMode?.type.startsWith('cam')) && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="w-full h-full pointer-events-none"
                  >
                    <path
                      d={maskSvgOutline}
                      fill="none"
                      stroke="rgba(251, 113, 133, 0.85)"
                      strokeWidth="1.2"
                      strokeDasharray="3 2"
                    />
                  </svg>
                )}

                {/* Corner Resize Handles */}
                {(camHovered || dragMode?.type.startsWith('cam')) &&
                  (['nw', 'ne', 'sw', 'se'] as const).map((corner) => {
                    const posClass =
                      corner === 'nw'
                        ? '-top-1.5 -left-1.5 cursor-nwse-resize'
                        : corner === 'ne'
                        ? '-top-1.5 -right-1.5 cursor-nesw-resize'
                        : corner === 'sw'
                        ? '-bottom-1.5 -left-1.5 cursor-nesw-resize'
                        : '-bottom-1.5 -right-1.5 cursor-nwse-resize';
                    return (
                      <div
                        key={corner}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setDragMode({
                            type: 'cam-resize',
                            corner,
                            startClientX: e.clientX,
                            startClientY: e.clientY,
                            origX: Math.max(
                              0,
                              Math.min(1 - cameraConfig.widthRatio, cameraConfig.x)
                            ),
                            origY: Math.max(
                              0,
                              Math.min(
                                1 -
                                  cameraConfig.widthRatio *
                                    (canvasDims.width / canvasDims.height),
                                cameraConfig.y
                              )
                            ),
                            origW: cameraConfig.widthRatio,
                          });
                        }}
                        className={`absolute w-3 h-3 rounded-xs bg-white border border-zinc-900 shadow ${posClass}`}
                      />
                    );
                  })}
              </div>
            )}

            {/* Interactive Custom Crop Region Selector */}
            {screenStream && captureMode === 'area' && isEditingCrop && (
              <div className="absolute inset-0 select-none touch-none">
                {/* Darkened outside scrims */}
                <div
                  className="absolute bg-black/60 pointer-events-none"
                  style={{left: 0, top: 0, right: 0, height: `${cropRect.y * 100}%`}}
                />
                <div
                  className="absolute bg-black/60 pointer-events-none"
                  style={{
                    left: 0,
                    top: `${(cropRect.y + cropRect.height) * 100}%`,
                    right: 0,
                    bottom: 0,
                  }}
                />
                <div
                  className="absolute bg-black/60 pointer-events-none"
                  style={{
                    left: 0,
                    top: `${cropRect.y * 100}%`,
                    width: `${cropRect.x * 100}%`,
                    height: `${cropRect.height * 100}%`,
                  }}
                />
                <div
                  className="absolute bg-black/60 pointer-events-none"
                  style={{
                    left: `${(cropRect.x + cropRect.width) * 100}%`,
                    top: `${cropRect.y * 100}%`,
                    right: 0,
                    height: `${cropRect.height * 100}%`,
                  }}
                />

                {/* Active crop box */}
                <div
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDragMode({
                      type: 'crop-move',
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      orig: cropRect,
                    });
                  }}
                  style={{
                    left: `${cropRect.x * 100}%`,
                    top: `${cropRect.y * 100}%`,
                    width: `${cropRect.width * 100}%`,
                    height: `${cropRect.height * 100}%`,
                  }}
                  className="absolute border-2 border-rose-500 cursor-move"
                >
                  {/* Rule of thirds hairlines */}
                  <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
                    <div className="border-r border-b border-white/15" />
                    <div className="border-r border-b border-white/15" />
                    <div className="border-b border-white/15" />
                    <div className="border-r border-b border-white/15" />
                    <div className="border-r border-b border-white/15" />
                    <div className="border-b border-white/15" />
                    <div className="border-r border-white/15" />
                    <div className="border-r border-white/15" />
                    <div />
                  </div>

                  {/* Resize handles */}
                  {(['nw', 'ne', 'sw', 'se', 'n', 's', 'e', 'w'] as const).map((edge) => {
                    const cls =
                      edge === 'nw'
                        ? '-top-1.5 -left-1.5 cursor-nwse-resize'
                        : edge === 'ne'
                        ? '-top-1.5 -right-1.5 cursor-nesw-resize'
                        : edge === 'sw'
                        ? '-bottom-1.5 -left-1.5 cursor-nesw-resize'
                        : edge === 'se'
                        ? '-bottom-1.5 -right-1.5 cursor-nwse-resize'
                        : edge === 'n'
                        ? '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize'
                        : edge === 's'
                        ? '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize'
                        : edge === 'w'
                        ? 'top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize'
                        : 'top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize';

                    return (
                      <div
                        key={edge}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setDragMode({
                            type: 'crop-resize',
                            edge,
                            startClientX: e.clientX,
                            startClientY: e.clientY,
                            orig: cropRect,
                          });
                        }}
                        className={`absolute w-3 h-3 rounded-xs bg-rose-500 border border-white shadow ${cls}`}
                      />
                    );
                  })}
                </div>

                {/* Apply Crop floating button */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-[#10131B]/95 border border-white/[0.12] px-3 py-1.5 rounded-lg shadow-xl">
                  <span className="text-xs text-zinc-300">
                    Ajusta el recuadro al área deseada
                  </span>
                  <button
                    type="button"
                    onClick={onFinishEditCrop}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Aplicar recorte</span>
                  </button>
                </div>
              </div>
            )}

            {/* Quick Edit Crop button when Area mode is active and previewing cropped output */}
            {screenStream && captureMode === 'area' && !isEditingCrop && recordingState === 'idle' && (
              <button
                type="button"
                onClick={onStartEditCrop}
                className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#10131B]/85 hover:bg-[#10131B] text-zinc-200 border border-white/[0.12] backdrop-blur-sm transition-colors cursor-pointer"
              >
                <Crop className="w-3.5 h-3.5" />
                <span>Reajustar área</span>
              </button>
            )}

              {/* Countdown overlay */}
              {recordingState === 'countdown' && countdownValue !== null && (
                <div className="absolute inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center">
                  <span className="font-display text-7xl font-bold text-white tabular-nums">
                    {countdownValue}
                  </span>
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* Studio Transport Control Bar */}
      <footer className="h-16 shrink-0 border-t border-white/[0.08] bg-[#10131B] px-6 flex items-center justify-between gap-4">
        {/* Left: Live Recording Status + Timer */}
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex items-center gap-2.5">
            {recordingState === 'recording' ? (
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
            ) : recordingState === 'paused' ? (
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
            ) : (
              <Radio className="w-4 h-4 text-zinc-500 shrink-0" />
            )}
            <span className="text-xs font-medium text-zinc-200 whitespace-nowrap">
              {recordingState === 'recording'
                ? 'Grabando'
                : recordingState === 'paused'
                ? 'En pausa'
                : recordingState === 'countdown'
                ? 'Preparando...'
                : 'Listo para grabar'}
            </span>
          </div>

          <span className="text-zinc-700" aria-hidden="true">
            ·
          </span>

          <span className="font-mono text-base font-semibold text-white tabular-nums tracking-tight">
            {formatDuration(elapsedMs)}
          </span>

          <span className="hidden xl:inline text-zinc-700" aria-hidden="true">
            ·
          </span>

          <div className="hidden xl:flex items-center gap-2 text-xs text-zinc-400 tabular-nums truncate">
            <span>
              {canvasDims.width}×{canvasDims.height}
            </span>
            <span aria-hidden="true">·</span>
            <span>{outputConfig.fps} fps</span>
            <span aria-hidden="true">·</span>
            <span>
              {[
                cameraConfig.enabled && cameraStream ? 'Cámara' : null,
                systemAudioEnabled && hasSystemAudioTrack ? 'Audio equipo' : null,
                micEnabled ? 'Micrófono' : null,
                subtitleConfig.enabled
                  ? isDictating
                    ? `Dictando (${subtitleCount})`
                    : 'Subtítulos'
                  : null,
              ]
                .filter(Boolean)
                .join(' / ') || 'Solo vídeo'}
            </span>
          </div>
        </div>

        {/* Right: Primary Recording Transport Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          {recordingState === 'idle' && (
            <button
              type="button"
              disabled={!screenStream && !cameraStream}
              onClick={onStartRecording}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-white" />
              <span>{screenStream ? 'Iniciar grabación' : 'Grabar cámara'}</span>
            </button>
          )}

          {(recordingState === 'recording' || recordingState === 'paused') && (
            <>
              {recordingState === 'recording' ? (
                <button
                  type="button"
                  onClick={onPauseRecording}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-white/[0.08] hover:bg-white/[0.14] text-white border border-white/[0.08] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pausar</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onResumeRecording}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Reanudar</span>
                </button>
              )}

              <button
                type="button"
                onClick={onStopRecording}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Detener y guardar</span>
              </button>
            </>
          )}
        </div>
      </footer>
    </main>
  );
};
