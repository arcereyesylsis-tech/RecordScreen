export type CaptureMode = 'screen' | 'window' | 'area';

export type MaskShape =
  | 'circle'
  | 'square'
  | 'squircle'
  | 'hexagon'
  | 'octagon'
  | 'diamond'
  | 'triangle'
  | 'star'
  | 'custom';

export interface Point2D {
  x: number; // Normalized 0..1 within camera box
  y: number; // Normalized 0..1 within camera box
}

export interface CameraOverlayConfig {
  enabled: boolean;
  deviceId: string;
  mirror: boolean;
  shape: MaskShape;
  /** 0 to 50 (percentage of half-size for square mask) */
  cornerRadius: number;
  /** Custom polygon vertices in normalized 0..1 coordinates */
  customVertices: Point2D[];
  /** Helper parameters used when generating regular/star custom polygons */
  polygonSides: number;
  polygonRotation: number;
  polygonInnerRadius: number;
  /** Normalized 0..1 position of top-left corner within output frame */
  x: number;
  y: number;
  /** Normalized 0.10..0.60 width relative to output frame width */
  widthRatio: number;
  /** 0.1 to 1.0 */
  opacity: number;
  /** Border thickness in px (at 1080p reference) */
  borderWidth: number;
  borderColor: string;
}

export interface CropRect {
  x: number; // Normalized 0..1
  y: number; // Normalized 0..1
  width: number; // Normalized 0.05..1
  height: number; // Normalized 0.05..1
}

export interface AudioConfig {
  systemEnabled: boolean;
  systemGain: number; // 0..1.5
  micEnabled: boolean;
  micDeviceId: string;
  micGain: number; // 0..1.5
}

export type OutputResolution = 'source' | '1080p' | '720p';

export interface OutputConfig {
  resolution: OutputResolution;
  fps: 30 | 60;
  countdownSeconds: 0 | 3;
}

export type RecordingState = 'idle' | 'countdown' | 'recording' | 'paused';

export type ExportFormat = 'mp4' | 'webm' | 'mov' | 'mkv' | 'gif';

export type ExportQuality = 'high' | 'medium' | 'compact';

export type ExportScale = 'original' | '1080p' | '720p' | '480p';

export interface ExportedVariant {
  url: string;
  sizeBytes: number;
  filename: string;
}

export type SubtitlePositionPreset = 'bottom' | 'middle' | 'top' | 'custom';
export type SubtitleFillMode = 'solid' | 'gradient';
export type SubtitleBackgroundMode = 'none' | 'box' | 'pill' | 'word-highlight';
export type SubtitleAnimation =
  | 'none'
  | 'fade'
  | 'pop'
  | 'slide-up'
  | 'typewriter'
  | 'karaoke'
  | 'blur-in';

export interface SubtitleStyleConfig {
  enabled: boolean;
  language: string;
  showLivePreview: boolean;
  positionPreset: SubtitlePositionPreset;
  /** Normalized 0..1 anchor X */
  posX: number;
  /** Normalized 0..1 anchor Y */
  posY: number;
  /** Percentage of frame width (40..95) */
  maxWidthPct: number;
  /** Maximum visible subtitle rows at once (default 2) */
  maxLines: number;
  textAlign: 'left' | 'center' | 'right';
  fontFamily: string;
  /** Font size in px relative to 1080p height */
  fontSize: number;
  fontWeight: '400' | '600' | '700' | '800' | '900';
  italic: boolean;
  uppercase: boolean;
  letterSpacing: number;
  lineHeight: number;
  fillMode: SubtitleFillMode;
  textColor: string;
  gradientColor1: string;
  gradientColor2: string;
  gradientAngle: number;
  outlineEnabled: boolean;
  outlineColor: string;
  outlineWidth: number;
  shadowEnabled: boolean;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  effect3dEnabled: boolean;
  effect3dDepth: number;
  effect3dColor: string;
  effect3dAngle: number;
  backgroundMode: SubtitleBackgroundMode;
  backgroundColor: string;
  backgroundOpacity: number;
  backgroundPadding: number;
  backgroundRadius: number;
  highlightColor: string;
  animation: SubtitleAnimation;
  animationSpeed: number;
}

export interface SubtitleCue {
  id: string;
  startMs: number;
  endMs: number;
  text: string;
}

export interface RecordingItem {
  id: string;
  name: string;
  blob: Blob;
  url: string;
  mimeType: string;
  durationMs: number;
  width: number;
  height: number;
  hasAudio: boolean;
  createdAt: number;
  sizeBytes: number;
  subtitles: SubtitleCue[];
  subtitleStyle: SubtitleStyleConfig;
  exportedCache: Partial<Record<string, ExportedVariant>>;
}
