import type {SubtitleCue, SubtitleStyleConfig} from '../types/studio';

export const SUBTITLE_FONT_OPTIONS: Array<{label: string; value: string}> = [
  {label: 'Plus Jakarta Sans', value: 'Plus Jakarta Sans'},
  {label: 'Montserrat', value: 'Montserrat'},
  {label: 'Poppins', value: 'Poppins'},
  {label: 'Anton (Impacto)', value: 'Anton'},
  {label: 'DM Sans', value: 'DM Sans'},
  {label: 'Playfair Display (Serif)', value: 'Playfair Display'},
  {label: 'JetBrains Mono', value: 'JetBrains Mono'},
];

export const SUBTITLE_LANGUAGES: Array<{code: string; label: string}> = [
  {code: 'es-ES', label: 'Español (España)'},
  {code: 'es-MX', label: 'Español (México)'},
  {code: 'es-AR', label: 'Español (Argentina)'},
  {code: 'es-CO', label: 'Español (Colombia)'},
  {code: 'en-US', label: 'English (US)'},
  {code: 'en-GB', label: 'English (UK)'},
  {code: 'pt-BR', label: 'Português (Brasil)'},
  {code: 'fr-FR', label: 'Français'},
  {code: 'de-DE', label: 'Deutsch'},
  {code: 'it-IT', label: 'Italiano'},
];

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyleConfig = {
  enabled: true,
  language: 'es-ES',
  showLivePreview: true,
  positionPreset: 'bottom',
  posX: 0.5,
  posY: 0.87,
  maxWidthPct: 82,
  maxLines: 2,
  textAlign: 'center',
  fontFamily: 'Montserrat',
  fontSize: 48,
  fontWeight: '800',
  italic: false,
  uppercase: false,
  letterSpacing: 0,
  lineHeight: 1.25,
  fillMode: 'solid',
  textColor: '#ffffff',
  gradientColor1: '#fb7185',
  gradientColor2: '#f59e0b',
  gradientAngle: 90,
  outlineEnabled: true,
  outlineColor: '#090b10',
  outlineWidth: 5,
  shadowEnabled: true,
  shadowColor: 'rgba(0,0,0,0.85)',
  shadowBlur: 12,
  shadowOffsetX: 0,
  shadowOffsetY: 4,
  effect3dEnabled: false,
  effect3dDepth: 6,
  effect3dColor: '#be123c',
  effect3dAngle: 135,
  backgroundMode: 'none',
  backgroundColor: '#090b10',
  backgroundOpacity: 0,
  backgroundPadding: 14,
  backgroundRadius: 12,
  highlightColor: '#f43f5e',
  animation: 'pop',
  animationSpeed: 1,
};

export const SUBTITLE_STYLE_PRESETS: Array<{
  id: string;
  label: string;
  patch: Partial<SubtitleStyleConfig>;
}> = [
  {
    id: 'classic',
    label: 'Cine clásico',
    patch: {
      fontFamily: 'DM Sans',
      fontSize: 42,
      fontWeight: '600',
      italic: false,
      uppercase: false,
      fillMode: 'solid',
      textColor: '#f8fafc',
      outlineEnabled: true,
      outlineColor: '#000000',
      outlineWidth: 3,
      shadowEnabled: true,
      shadowColor: 'rgba(0,0,0,0.9)',
      shadowBlur: 8,
      shadowOffsetX: 0,
      shadowOffsetY: 2,
      effect3dEnabled: false,
      backgroundMode: 'box',
      backgroundColor: '#000000',
      backgroundOpacity: 0.68,
      backgroundPadding: 12,
      backgroundRadius: 6,
      animation: 'fade',
    },
  },
  {
    id: 'creator3d',
    label: 'Creador 3D',
    patch: {
      fontFamily: 'Montserrat',
      fontSize: 54,
      fontWeight: '900',
      italic: false,
      uppercase: true,
      fillMode: 'gradient',
      gradientColor1: '#fde047',
      gradientColor2: '#fb923c',
      gradientAngle: 180,
      outlineEnabled: true,
      outlineColor: '#0f172a',
      outlineWidth: 6,
      shadowEnabled: true,
      shadowColor: 'rgba(0,0,0,0.85)',
      shadowBlur: 14,
      shadowOffsetX: 0,
      shadowOffsetY: 6,
      effect3dEnabled: true,
      effect3dDepth: 7,
      effect3dColor: '#9a3412',
      effect3dAngle: 135,
      backgroundMode: 'none',
      animation: 'pop',
    },
  },
  {
    id: 'karaoke',
    label: 'Karaoke activo',
    patch: {
      fontFamily: 'Poppins',
      fontSize: 50,
      fontWeight: '800',
      italic: false,
      uppercase: false,
      fillMode: 'solid',
      textColor: '#ffffff',
      outlineEnabled: true,
      outlineColor: '#090b10',
      outlineWidth: 4,
      shadowEnabled: true,
      shadowColor: 'rgba(0,0,0,0.75)',
      shadowBlur: 10,
      shadowOffsetX: 0,
      shadowOffsetY: 3,
      effect3dEnabled: false,
      backgroundMode: 'word-highlight',
      backgroundColor: '#090b10',
      backgroundOpacity: 0.65,
      backgroundPadding: 12,
      backgroundRadius: 10,
      highlightColor: '#e11d48',
      animation: 'karaoke',
    },
  },
  {
    id: 'neon',
    label: 'Neón degradado',
    patch: {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 48,
      fontWeight: '800',
      italic: false,
      uppercase: false,
      fillMode: 'gradient',
      gradientColor1: '#38bdf8',
      gradientColor2: '#f43f5e',
      gradientAngle: 45,
      outlineEnabled: true,
      outlineColor: '#090b10',
      outlineWidth: 3,
      shadowEnabled: true,
      shadowColor: 'rgba(56,189,248,0.8)',
      shadowBlur: 22,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      effect3dEnabled: false,
      backgroundMode: 'pill',
      backgroundColor: '#090b10',
      backgroundOpacity: 0.55,
      backgroundPadding: 14,
      backgroundRadius: 18,
      animation: 'blur-in',
    },
  },
  {
    id: 'editorial',
    label: 'Editorial limpio',
    patch: {
      fontFamily: 'Playfair Display',
      fontSize: 46,
      fontWeight: '700',
      italic: true,
      uppercase: false,
      fillMode: 'solid',
      textColor: '#fefce8',
      outlineEnabled: false,
      shadowEnabled: true,
      shadowColor: 'rgba(0,0,0,0.7)',
      shadowBlur: 14,
      shadowOffsetX: 0,
      shadowOffsetY: 4,
      effect3dEnabled: false,
      backgroundMode: 'none',
      animation: 'slide-up',
    },
  },
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim();
  if (clean.startsWith('rgb')) return clean;
  const raw = clean.replace('#', '');
  if (raw.length === 3) {
    const r = parseInt(raw[0] + raw[0], 16);
    const g = parseInt(raw[1] + raw[1], 16);
    const b = parseInt(raw[2] + raw[2], 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  if (raw.length === 6) {
    const r = parseInt(raw.slice(0, 2), 16);
    const g = parseInt(raw.slice(2, 4), 16);
    const b = parseInt(raw.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  return `rgba(9,11,16,${alpha})`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const clamped = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, clamped);
  } else {
    ctx.moveTo(x + clamped, y);
    ctx.lineTo(x + w - clamped, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + clamped);
    ctx.lineTo(x + w, y + h - clamped);
    ctx.quadraticCurveTo(x + w, y + h, x + w - clamped, y + h);
    ctx.lineTo(x + clamped, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - clamped);
    ctx.lineTo(x, y + clamped);
    ctx.quadraticCurveTo(x, y, x + clamped, y);
  }
  ctx.closePath();
}

function measureWordWithSpacing(
  ctx: CanvasRenderingContext2D,
  text: string,
  letterSpacing: number
): number {
  if (Math.abs(letterSpacing) < 0.01) {
    return ctx.measureText(text).width;
  }
  const chars = Array.from(text);
  let width = 0;
  for (let i = 0; i < chars.length; i++) {
    width += ctx.measureText(chars[i]).width;
    if (i < chars.length - 1) width += letterSpacing;
  }
  return width;
}

function drawTextWithSpacing(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  letterSpacing: number,
  mode: 'fill' | 'stroke'
): void {
  if (Math.abs(letterSpacing) < 0.01) {
    if (mode === 'stroke') ctx.strokeText(text, x, y);
    else ctx.fillText(text, x, y);
    return;
  }
  let cursorX = x;
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (mode === 'stroke') ctx.strokeText(ch, cursorX, y);
    else ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + letterSpacing;
  }
}

interface LayoutLine {
  words: Array<{
    text: string;
    globalWordIndex: number;
    width: number;
    xOffset: number;
  }>;
  totalWidth: number;
}

function wrapWordsIntoLines(
  ctx: CanvasRenderingContext2D,
  words: string[],
  maxWidth: number,
  spaceWidth: number,
  letterSpacing: number
): LayoutLine[] {
  const lines: LayoutLine[] = [];
  let currentWords: Array<{text: string; globalWordIndex: number; width: number}> = [];
  let currentWidth = 0;

  words.forEach((word, idx) => {
    const w = measureWordWithSpacing(ctx, word, letterSpacing);
    const added = currentWords.length === 0 ? w : spaceWidth + w;

    if (currentWords.length > 0 && currentWidth + added > maxWidth) {
      let xCursor = 0;
      const positioned = currentWords.map((item, i) => {
        const xOffset = xCursor;
        xCursor += item.width + (i < currentWords.length - 1 ? spaceWidth : 0);
        return {...item, xOffset};
      });
      lines.push({words: positioned, totalWidth: currentWidth});
      currentWords = [{text: word, globalWordIndex: idx, width: w}];
      currentWidth = w;
    } else {
      currentWords.push({text: word, globalWordIndex: idx, width: w});
      currentWidth += added;
    }
  });

  if (currentWords.length > 0) {
    let xCursor = 0;
    const positioned = currentWords.map((item, i) => {
      const xOffset = xCursor;
      xCursor += item.width + (i < currentWords.length - 1 ? spaceWidth : 0);
      return {...item, xOffset};
    });
    lines.push({words: positioned, totalWidth: currentWidth});
  }

  return lines;
}

export function getActiveSubtitleCue(
  cues: SubtitleCue[],
  currentTimeMs: number
): SubtitleCue | null {
  for (let i = cues.length - 1; i >= 0; i--) {
    const c = cues[i];
    if (currentTimeMs >= c.startMs && currentTimeMs <= c.endMs) {
      return c;
    }
  }
  return null;
}

export function renderSubtitleTextToCanvas(
  ctx: CanvasRenderingContext2D,
  text: string,
  style: SubtitleStyleConfig,
  canvasWidth: number,
  canvasHeight: number,
  cueProgress = 1,
  cueElapsedMs = 9999,
  overflowMode: 'paginate' | 'tail' = 'tail'
): void {
  const rawText = text.trim();
  if (!rawText) return;

  const scale = canvasHeight / 1080;
  const fontSize = Math.max(12, Math.round(style.fontSize * scale));
  const letterSpacing = style.letterSpacing * scale;
  const lineHeightPx = fontSize * style.lineHeight;
  const maxWidth = (Math.max(30, Math.min(96, style.maxWidthPct)) / 100) * canvasWidth;

  const formatted = style.uppercase ? rawText.toUpperCase() : rawText;
  const allWords = formatted.split(/\s+/).filter(Boolean);
  if (allWords.length === 0) return;

  // Typewriter reveals characters progressively; others show all words
  const speed = Math.max(0.4, Math.min(2.5, style.animationSpeed));
  const animWindowMs = 360 / speed;
  const enterT = Math.max(0, Math.min(1, cueElapsedMs / animWindowMs));
  const easeOutBack = (t: number) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

  let visibleWords = allWords;
  if (style.animation === 'typewriter') {
    const charTotal = formatted.length;
    const revealedChars = Math.max(1, Math.ceil(charTotal * Math.min(1, cueProgress * 1.15)));
    let acc = 0;
    const sliced: string[] = [];
    for (const w of allWords) {
      if (acc >= revealedChars) break;
      const remain = revealedChars - acc;
      if (remain >= w.length) {
        sliced.push(w);
        acc += w.length + 1;
      } else {
        sliced.push(w.slice(0, remain));
        break;
      }
    }
    visibleWords = sliced.length > 0 ? sliced : [allWords[0].slice(0, 1)];
  }

  ctx.save();
  ctx.font = `${style.italic ? 'italic ' : ''}${style.fontWeight} ${fontSize}px "${style.fontFamily}", "Plus Jakarta Sans", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const spaceWidth = Math.max(fontSize * 0.28, ctx.measureText(' ').width + letterSpacing);
  const allWrappedLines = wrapWordsIntoLines(ctx, visibleWords, maxWidth, spaceWidth, letterSpacing);
  if (allWrappedLines.length === 0) {
    ctx.restore();
    return;
  }

  const maxLines = Math.max(1, Math.min(6, Math.round(style.maxLines || 2)));
  let lines = allWrappedLines;
  if (allWrappedLines.length > maxLines) {
    if (style.animation === 'typewriter' || overflowMode === 'tail') {
      lines = allWrappedLines.slice(-maxLines);
    } else {
      const totalPages = Math.ceil(allWrappedLines.length / maxLines);
      const clampedProg = Math.max(0, Math.min(0.9999, cueProgress));
      const pageIdx = Math.min(totalPages - 1, Math.floor(clampedProg * totalPages));
      lines = allWrappedLines.slice(pageIdx * maxLines, (pageIdx + 1) * maxLines);
    }
  }

  const blockWidth = Math.max(...lines.map((l) => l.totalWidth));
  const blockHeight = lines.length * lineHeightPx;

  // Compute anchor position
  let anchorX = canvasWidth * 0.5;
  let anchorY = canvasHeight * 0.87;
  if (style.positionPreset === 'top') {
    anchorX = canvasWidth * 0.5;
    anchorY = canvasHeight * 0.12;
  } else if (style.positionPreset === 'middle') {
    anchorX = canvasWidth * 0.5;
    anchorY = canvasHeight * 0.5;
  } else if (style.positionPreset === 'bottom') {
    anchorX = canvasWidth * 0.5;
    anchorY = canvasHeight * 0.87;
  } else {
    anchorX = canvasWidth * Math.max(0.05, Math.min(0.95, style.posX));
    anchorY = canvasHeight * Math.max(0.06, Math.min(0.94, style.posY));
  }

  // Clamp block inside frame
  const pad = style.backgroundPadding * scale;
  let blockLeft =
    style.textAlign === 'left'
      ? anchorX
      : style.textAlign === 'right'
      ? anchorX - blockWidth
      : anchorX - blockWidth / 2;
  blockLeft = Math.max(pad + 8 * scale, Math.min(canvasWidth - blockWidth - pad - 8 * scale, blockLeft));

  let blockTop = anchorY - blockHeight / 2;
  blockTop = Math.max(pad + 8 * scale, Math.min(canvasHeight - blockHeight - pad - 8 * scale, blockTop));

  // Animation transforms
  let alphaMult = 1;
  let scaleTransform = 1;
  let translateY = 0;

  if (style.animation === 'fade') {
    alphaMult = easeOutCubic(enterT);
  } else if (style.animation === 'pop') {
    alphaMult = Math.min(1, enterT * 2.2);
    scaleTransform = 0.72 + 0.28 * easeOutBack(enterT);
  } else if (style.animation === 'slide-up') {
    alphaMult = easeOutCubic(enterT);
    translateY = (1 - easeOutCubic(enterT)) * 28 * scale;
  } else if (style.animation === 'blur-in') {
    alphaMult = easeOutCubic(enterT);
    const blurPx = Math.max(0, (1 - easeOutCubic(enterT)) * 10 * scale);
    if (blurPx > 0.3 && 'filter' in ctx) {
      ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
    }
  }

  ctx.globalAlpha = Math.max(0, Math.min(1, alphaMult));

  const centerX = blockLeft + blockWidth / 2;
  const centerY = blockTop + blockHeight / 2 + translateY;
  ctx.translate(centerX, centerY);
  ctx.scale(scaleTransform, scaleTransform);
  ctx.translate(-centerX, -(blockTop + blockHeight / 2));

  // Active word index for karaoke / word-highlight
  const activeWordIdx = Math.min(
    allWords.length - 1,
    Math.max(0, Math.floor(Math.max(0, Math.min(0.999, cueProgress)) * allWords.length))
  );

  // Background rendering
  if (
    (style.backgroundMode === 'box' || style.backgroundMode === 'pill') &&
    style.backgroundOpacity > 0.005
  ) {
    const radius =
      style.backgroundMode === 'pill'
        ? Math.min(999, Math.max(style.backgroundRadius * scale, blockHeight / 2 + pad))
        : style.backgroundRadius * scale;
    ctx.save();
    ctx.fillStyle = hexToRgba(style.backgroundColor, style.backgroundOpacity);
    drawRoundedRect(
      ctx,
      blockLeft - pad,
      blockTop - pad * 0.65,
      blockWidth + pad * 2,
      blockHeight + pad * 1.3,
      radius
    );
    ctx.fill();
    ctx.restore();
  } else if (style.backgroundMode === 'word-highlight' && style.backgroundOpacity > 0.005) {
    // Soft backdrop under the full block plus highlighted active word pill
    ctx.save();
    ctx.fillStyle = hexToRgba(style.backgroundColor, style.backgroundOpacity * 0.75);
    drawRoundedRect(
      ctx,
      blockLeft - pad,
      blockTop - pad * 0.65,
      blockWidth + pad * 2,
      blockHeight + pad * 1.3,
      style.backgroundRadius * scale
    );
    ctx.fill();
    ctx.restore();
  }

  // Build text fill style (solid or linear gradient)
  let mainFillStyle: string | CanvasGradient = style.textColor;
  if (style.fillMode === 'gradient') {
    const rad = ((style.gradientAngle - 90) * Math.PI) / 180;
    const dx = Math.cos(rad) * (blockWidth * 0.55);
    const dy = Math.sin(rad) * (blockHeight * 0.55 + fontSize * 0.4);
    const cx = blockLeft + blockWidth / 2;
    const cy = blockTop + blockHeight / 2;
    const grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    grad.addColorStop(0, style.gradientColor1);
    grad.addColorStop(1, style.gradientColor2);
    mainFillStyle = grad;
  }

  // Draw line by line
  lines.forEach((line, lineIdx) => {
    const lineX =
      style.textAlign === 'left'
        ? blockLeft
        : style.textAlign === 'right'
        ? blockLeft + (blockWidth - line.totalWidth)
        : blockLeft + (blockWidth - line.totalWidth) / 2;
    const lineY = blockTop + lineIdx * lineHeightPx + lineHeightPx / 2;

    line.words.forEach((wordObj) => {
      const wx = lineX + wordObj.xOffset;
      const isWordActive = wordObj.globalWordIndex === activeWordIdx;
      const isKaraoke = style.animation === 'karaoke';
      const isSpoken = wordObj.globalWordIndex <= activeWordIdx;

      // Per-word highlight pill
      if (style.backgroundMode === 'word-highlight' && isWordActive) {
        const wPadX = Math.max(6 * scale, pad * 0.55);
        const wPadY = Math.max(3 * scale, pad * 0.25);
        ctx.save();
        ctx.fillStyle = style.highlightColor;
        drawRoundedRect(
          ctx,
          wx - wPadX,
          lineY - fontSize * 0.52 - wPadY,
          wordObj.width + wPadX * 2,
          fontSize * 1.04 + wPadY * 2,
          Math.max(4 * scale, style.backgroundRadius * scale * 0.7)
        );
        ctx.fill();
        ctx.restore();
      }

      // 3D Extrusion layers
      if (style.effect3dEnabled && style.effect3dDepth > 0) {
        const depthSteps = Math.max(1, Math.round(style.effect3dDepth * scale));
        const rad3d = (style.effect3dAngle * Math.PI) / 180;
        const stepX = Math.cos(rad3d);
        const stepY = Math.sin(rad3d);

        ctx.save();
        ctx.fillStyle = style.effect3dColor;
        if (style.outlineEnabled) {
          ctx.strokeStyle = style.effect3dColor;
          ctx.lineWidth = Math.max(1, style.outlineWidth * scale);
          ctx.lineJoin = 'round';
        }
        for (let d = depthSteps; d >= 1; d--) {
          const ox = wx + stepX * d;
          const oy = lineY + stepY * d;
          if (style.outlineEnabled) {
            drawTextWithSpacing(ctx, wordObj.text, ox, oy, letterSpacing, 'stroke');
          }
          drawTextWithSpacing(ctx, wordObj.text, ox, oy, letterSpacing, 'fill');
        }
        ctx.restore();
      }

      // Shadow / Glow layer
      ctx.save();
      if (style.shadowEnabled) {
        ctx.shadowColor = style.shadowColor;
        ctx.shadowBlur = style.shadowBlur * scale;
        ctx.shadowOffsetX = style.shadowOffsetX * scale;
        ctx.shadowOffsetY = style.shadowOffsetY * scale;
      }

      // Outline stroke
      if (style.outlineEnabled && style.outlineWidth > 0) {
        ctx.strokeStyle = style.outlineColor;
        ctx.lineWidth = Math.max(1, style.outlineWidth * 2 * scale);
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        drawTextWithSpacing(ctx, wordObj.text, wx, lineY, letterSpacing, 'stroke');
      }

      // Clear shadow on fill if outline already cast it cleanly, or keep glow when no outline
      if (style.outlineEnabled && style.outlineWidth > 0) {
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
      }

      // Fill color (karaoke highlights active/spoken word unless word-highlight box handles it)
      if (isKaraoke && style.backgroundMode !== 'word-highlight') {
        if (isWordActive) {
          ctx.fillStyle = style.highlightColor;
        } else if (isSpoken) {
          ctx.fillStyle = mainFillStyle;
        } else {
          ctx.fillStyle = mainFillStyle;
          ctx.globalAlpha = Math.max(0.42, ctx.globalAlpha * 0.58);
        }
      } else {
        ctx.fillStyle = mainFillStyle;
      }

      drawTextWithSpacing(ctx, wordObj.text, wx, lineY, letterSpacing, 'fill');
      ctx.restore();
    });
  });

  ctx.restore();
}

export function renderSubtitleAtTime(
  ctx: CanvasRenderingContext2D,
  cues: SubtitleCue[],
  style: SubtitleStyleConfig,
  currentTimeMs: number,
  canvasWidth: number,
  canvasHeight: number
): void {
  const cue = getActiveSubtitleCue(cues, currentTimeMs);
  if (!cue) return;
  const duration = Math.max(150, cue.endMs - cue.startMs);
  const elapsed = Math.max(0, currentTimeMs - cue.startMs);
  const progress = Math.max(0, Math.min(1, elapsed / duration));
  renderSubtitleTextToCanvas(
    ctx,
    cue.text,
    style,
    canvasWidth,
    canvasHeight,
    progress,
    elapsed,
    'paginate'
  );
}

export function splitTranscriptIntoCues(
  text: string,
  startMs: number,
  endMs: number,
  maxWordsPerCue = 9
): SubtitleCue[] {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (!clean) return [];
  const words = clean.split(' ');
  const safeEnd = Math.max(startMs + 700, endMs);

  if (words.length <= maxWordsPerCue) {
    return [
      {
        id: `cue_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        startMs: Math.round(startMs),
        endMs: Math.round(safeEnd),
        text: clean,
      },
    ];
  }

  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += maxWordsPerCue) {
    chunks.push(words.slice(i, i + maxWordsPerCue).join(' '));
  }

  const totalChars = chunks.reduce((acc, c) => acc + c.length, 0) || 1;
  const totalDuration = safeEnd - startMs;
  let cursor = startMs;

  return chunks.map((chunk, idx) => {
    const share = (chunk.length / totalChars) * totalDuration;
    const chunkStart = cursor;
    const chunkEnd = idx === chunks.length - 1 ? safeEnd : cursor + share;
    cursor = chunkEnd;
    return {
      id: `cue_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      startMs: Math.round(chunkStart),
      endMs: Math.max(Math.round(chunkStart + 350), Math.round(chunkEnd)),
      text: chunk,
    };
  });
}

function formatSrtTime(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const hours = Math.floor(clamped / 3600000);
  const minutes = Math.floor((clamped % 3600000) / 60000);
  const seconds = Math.floor((clamped % 60000) / 1000);
  const millis = clamped % 1000;
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const pad3 = (n: number) => String(n).padStart(3, '0');
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)},${pad3(millis)}`;
}

export function cuesToSrt(cues: SubtitleCue[]): string {
  return cues
    .slice()
    .sort((a, b) => a.startMs - b.startMs)
    .map((c, idx) => `${idx + 1}\n${formatSrtTime(c.startMs)} --> ${formatSrtTime(c.endMs)}\n${c.text.trim()}`)
    .join('\n\n');
}

export function parseSrtToCues(srt: string): SubtitleCue[] {
  const blocks = srt.replace(/\r\n/g, '\n').trim().split(/\n\s*\n/);
  const result: SubtitleCue[] = [];

  const toMs = (timeStr: string): number => {
    const m = timeStr.trim().match(/^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})$/);
    if (!m) return 0;
    const h = Number(m[1]);
    const min = Number(m[2]);
    const sec = Number(m[3]);
    const ms = Number(m[4].padEnd(3, '0'));
    return h * 3600000 + min * 60000 + sec * 1000 + ms;
  };

  blocks.forEach((block, idx) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx === -1) return;
    const [startStr, endStr] = lines[timeLineIdx].split('-->');
    const startMs = toMs(startStr);
    const endMs = Math.max(startMs + 300, toMs(endStr));
    const text = lines.slice(timeLineIdx + 1).join(' ').trim();
    if (!text) return;
    result.push({
      id: `srt_${Date.now()}_${idx}`,
      startMs,
      endMs,
      text,
    });
  });

  return result;
}
