import type {CameraOverlayConfig, MaskShape, Point2D} from '../types/studio';

export function generateRegularPolygonVertices(
  sides: number,
  rotationDeg = 0,
  innerRadiusRatio = 1
): Point2D[] {
  const clampedSides = Math.max(3, Math.min(16, Math.round(sides)));
  const isStar = innerRadiusRatio < 0.99;
  const totalPoints = isStar ? clampedSides * 2 : clampedSides;
  const rotRad = ((rotationDeg - 90) * Math.PI) / 180;
  const pts: Point2D[] = [];

  for (let i = 0; i < totalPoints; i++) {
    const angle = rotRad + (i * 2 * Math.PI) / totalPoints;
    const r = isStar && i % 2 === 1 ? 0.48 * innerRadiusRatio : 0.48;
    pts.push({
      x: Number((0.5 + r * Math.cos(angle)).toFixed(4)),
      y: Number((0.5 + r * Math.sin(angle)).toFixed(4)),
    });
  }
  return pts;
}

export function getShapeVertices(shape: MaskShape, config?: Partial<CameraOverlayConfig>): Point2D[] {
  switch (shape) {
    case 'triangle':
      return generateRegularPolygonVertices(3, 0, 1);
    case 'diamond':
      return generateRegularPolygonVertices(4, 0, 1);
    case 'hexagon':
      return generateRegularPolygonVertices(6, 0, 1);
    case 'octagon':
      return generateRegularPolygonVertices(8, 22.5, 1);
    case 'star':
      return generateRegularPolygonVertices(5, 0, 0.46);
    case 'custom':
      if (config?.customVertices && config.customVertices.length >= 3) {
        return config.customVertices;
      }
      return generateRegularPolygonVertices(
        config?.polygonSides ?? 5,
        config?.polygonRotation ?? 0,
        config?.polygonInnerRadius ?? 1
      );
    default:
      return [];
  }
}

export function traceCameraMaskPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  config: Pick<
    CameraOverlayConfig,
    'shape' | 'cornerRadius' | 'customVertices' | 'polygonSides' | 'polygonRotation' | 'polygonInnerRadius'
  >
): void {
  ctx.beginPath();
  const minSide = Math.min(w, h);

  if (config.shape === 'circle') {
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  if (config.shape === 'square') {
    const r = (Math.max(0, Math.min(50, config.cornerRadius)) / 100) * minSide;
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
    } else {
      const clampedR = Math.min(r, w / 2, h / 2);
      ctx.moveTo(x + clampedR, y);
      ctx.lineTo(x + w - clampedR, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + clampedR);
      ctx.lineTo(x + w, y + h - clampedR);
      ctx.quadraticCurveTo(x + w, y + h, x + w - clampedR, y + h);
      ctx.lineTo(x + clampedR, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - clampedR);
      ctx.lineTo(x, y + clampedR);
      ctx.quadraticCurveTo(x, y, x + clampedR, y);
    }
    ctx.closePath();
    return;
  }

  if (config.shape === 'squircle') {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const rx = w / 2;
    const ry = h / 2;
    const steps = 64;
    const n = 3.4;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      const cosT = Math.cos(t);
      const sinT = Math.sin(t);
      const px = cx + Math.sign(cosT) * Math.pow(Math.abs(cosT), 2 / n) * rx;
      const py = cy + Math.sign(sinT) * Math.pow(Math.abs(sinT), 2 / n) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    return;
  }

  const vertices = getShapeVertices(config.shape, config);
  if (vertices.length < 3) {
    ctx.rect(x, y, w, h);
    ctx.closePath();
    return;
  }

  vertices.forEach((pt, idx) => {
    const px = x + pt.x * w;
    const py = y + pt.y * h;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
}

export function getMaskSvgPath(
  w: number,
  h: number,
  config: Pick<
    CameraOverlayConfig,
    'shape' | 'cornerRadius' | 'customVertices' | 'polygonSides' | 'polygonRotation' | 'polygonInnerRadius'
  >
): string {
  if (config.shape === 'circle') {
    const cx = w / 2;
    const cy = h / 2;
    const rx = w / 2;
    const ry = h / 2;
    return `M ${cx - rx},${cy} a ${rx},${ry} 0 1,0 ${w},0 a ${rx},${ry} 0 1,0 -${w},0 Z`;
  }

  if (config.shape === 'square') {
    const minSide = Math.min(w, h);
    const r = Math.min((Math.max(0, Math.min(50, config.cornerRadius)) / 100) * minSide, w / 2, h / 2);
    if (r <= 0.1) {
      return `M 0,0 H ${w} V ${h} H 0 Z`;
    }
    return `M ${r},0 H ${w - r} Q ${w},0 ${w},${r} V ${h - r} Q ${w},${h} ${w - r},${h} H ${r} Q 0,${h} 0,${h - r} V ${r} Q 0,0 ${r},0 Z`;
  }

  if (config.shape === 'squircle') {
    const cx = w / 2;
    const cy = h / 2;
    const rx = w / 2;
    const ry = h / 2;
    const steps = 48;
    const n = 3.4;
    const cmds: string[] = [];
    for (let i = 0; i < steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      const cosT = Math.cos(t);
      const sinT = Math.sin(t);
      const px = cx + Math.sign(cosT) * Math.pow(Math.abs(cosT), 2 / n) * rx;
      const py = cy + Math.sign(sinT) * Math.pow(Math.abs(sinT), 2 / n) * ry;
      cmds.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(2)},${py.toFixed(2)}`);
    }
    cmds.push('Z');
    return cmds.join(' ');
  }

  const vertices = getShapeVertices(config.shape, config);
  if (vertices.length < 3) {
    return `M 0,0 H ${w} V ${h} H 0 Z`;
  }
  return (
    vertices
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${(pt.x * w).toFixed(2)},${(pt.y * h).toFixed(2)}`)
      .join(' ') + ' Z'
  );
}

export const POLYGON_PRESETS: Array<{label: string; vertices: Point2D[]}> = [
  {
    label: 'Pentágono',
    vertices: generateRegularPolygonVertices(5, 0, 1),
  },
  {
    label: 'Heptágono',
    vertices: generateRegularPolygonVertices(7, 0, 1),
  },
  {
    label: 'Estrella 6',
    vertices: generateRegularPolygonVertices(6, 0, 0.48),
  },
  {
    label: 'Escudo',
    vertices: [
      {x: 0.14, y: 0.08},
      {x: 0.86, y: 0.08},
      {x: 0.9, y: 0.52},
      {x: 0.5, y: 0.94},
      {x: 0.1, y: 0.52},
    ],
  },
  {
    label: 'Trapecio',
    vertices: [
      {x: 0.18, y: 0.1},
      {x: 0.82, y: 0.1},
      {x: 0.96, y: 0.9},
      {x: 0.04, y: 0.9},
    ],
  },
  {
    label: 'Corte diagonal',
    vertices: [
      {x: 0.06, y: 0.14},
      {x: 0.84, y: 0.04},
      {x: 0.94, y: 0.86},
      {x: 0.16, y: 0.96},
    ],
  },
];
