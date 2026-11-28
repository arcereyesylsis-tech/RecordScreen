import {FFmpeg} from '@ffmpeg/ffmpeg';
import {fetchFile, toBlobURL} from '@ffmpeg/util';
import type {ExportFormat, ExportQuality, ExportScale, RecordingItem} from '../types/studio';

let ffmpegInstance: FFmpeg | null = null;
let ffmpegLoadPromise: Promise<FFmpeg> | null = null;

async function getFFmpeg(onStatus?: (msg: string) => void): Promise<FFmpeg> {
  if (ffmpegInstance && ffmpegInstance.loaded) {
    return ffmpegInstance;
  }
  if (ffmpegLoadPromise) {
    return ffmpegLoadPromise;
  }

  ffmpegLoadPromise = (async () => {
    onStatus?.('Cargando motor multimedia...');
    const instance = new FFmpeg();
    const base = document.baseURI;
    const coreURL = await toBlobURL(new URL('ffmpeg/ffmpeg-core.js', base).href, 'text/javascript');
    const wasmURL = await toBlobURL(new URL('ffmpeg/ffmpeg-core.wasm', base).href, 'application/wasm');

    await instance.load({
      coreURL,
      wasmURL,
    });
    ffmpegInstance = instance;
    return instance;
  })().catch((err) => {
    ffmpegLoadPromise = null;
    throw err;
  });

  return ffmpegLoadPromise;
}

export interface ExportOptions {
  format: ExportFormat;
  quality: ExportQuality;
  scale: ExportScale;
  onProgress?: (percent: number) => void;
  onStatus?: (status: string) => void;
}

export interface ExportResult {
  blob: Blob;
  url: string;
  filename: string;
  mimeType: string;
}

const MIME_MAP: Record<ExportFormat, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mkv: 'video/x-matroska',
  gif: 'image/gif',
};

function sanitizeBaseName(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'grabacion'
  );
}

function getScaleFilter(scale: ExportScale): string {
  switch (scale) {
    case '1080p':
      return 'scale=trunc(min(1920\\,iw)/2)*2:-2:flags=lanczos';
    case '720p':
      return 'scale=trunc(min(1280\\,iw)/2)*2:-2:flags=lanczos';
    case '480p':
      return 'scale=trunc(min(854\\,iw)/2)*2:-2:flags=lanczos';
    default:
      return 'scale=trunc(iw/2)*2:trunc(ih/2)*2';
  }
}

export async function exportRecording(
  recording: RecordingItem,
  options: ExportOptions
): Promise<ExportResult> {
  const {format, quality, scale, onProgress, onStatus} = options;
  const baseName = sanitizeBaseName(recording.name);
  const filename = `${baseName}.${format}`;
  const mimeType = MIME_MAP[format];

  // Fast-path native download when recorded format matches target & original scale
  const isNativeWebm = recording.mimeType.includes('webm');
  const isNativeMp4 = recording.mimeType.includes('mp4');

  if (
    scale === 'original' &&
    quality === 'high' &&
    ((format === 'webm' && isNativeWebm) || (format === 'mp4' && isNativeMp4))
  ) {
    onStatus?.('Preparando archivo original...');
    onProgress?.(100);
    const url = URL.createObjectURL(recording.blob);
    return {
      blob: recording.blob,
      url,
      filename,
      mimeType,
    };
  }

  const ffmpeg = await getFFmpeg(onStatus);
  const inputExt = isNativeMp4 ? 'mp4' : 'webm';
  const inputName = `input_${recording.id}.${inputExt}`;
  const outputName = `output_${recording.id}.${format}`;

  const progressHandler = ({progress}: {progress: number}) => {
    const pct = Math.max(0, Math.min(99, Math.round(progress * 100)));
    onProgress?.(pct);
  };

  ffmpeg.on('progress', progressHandler);

  try {
    onStatus?.('Leyendo pista grabada...');
    onProgress?.(4);
    await ffmpeg.writeFile(inputName, await fetchFile(recording.blob));

    onStatus?.(`Codificando en formato ${format.toUpperCase()}...`);
    const scaleFilter = getScaleFilter(scale);

    let args: string[] = [];
    const crfH264 = quality === 'high' ? '20' : quality === 'medium' ? '25' : '30';
    const vpxBitrate = quality === 'high' ? '4M' : quality === 'medium' ? '2M' : '950k';

    if (format === 'mp4') {
      args = [
        '-i',
        inputName,
        '-vf',
        scaleFilter,
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-crf',
        crfH264,
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '160k',
        '-movflags',
        '+faststart',
        outputName,
      ];
    } else if (format === 'mov') {
      args = [
        '-i',
        inputName,
        '-vf',
        scaleFilter,
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-crf',
        crfH264,
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '160k',
        '-f',
        'mov',
        outputName,
      ];
    } else if (format === 'webm') {
      if (isNativeWebm && scale === 'original' && quality === 'high') {
        args = ['-i', inputName, '-c', 'copy', outputName];
      } else {
        args = [
          '-i',
          inputName,
          '-vf',
          scaleFilter,
          '-c:v',
          'libvpx',
          '-deadline',
          'realtime',
          '-cpu-used',
          '8',
          '-b:v',
          vpxBitrate,
          '-c:a',
          'libopus',
          '-b:a',
          '128k',
          outputName,
        ];
      }
    } else if (format === 'mkv') {
      if (scale === 'original') {
        args = ['-i', inputName, '-c', 'copy', '-f', 'matroska', outputName];
      } else {
        args = [
          '-i',
          inputName,
          '-vf',
          scaleFilter,
          '-c:v',
          'libx264',
          '-preset',
          'ultrafast',
          '-crf',
          crfH264,
          '-pix_fmt',
          'yuv420p',
          '-c:a',
          'aac',
          '-f',
          'matroska',
          outputName,
        ];
      }
    } else if (format === 'gif') {
      const gifWidth = scale === '480p' ? 480 : scale === '720p' ? 720 : scale === '1080p' ? 960 : 640;
      const gifFps = quality === 'high' ? 15 : quality === 'medium' ? 12 : 8;
      args = [
        '-i',
        inputName,
        '-vf',
        `fps=${gifFps},scale=${gifWidth}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer`,
        '-loop',
        '0',
        outputName,
      ];
    }

    const exitCode = await ffmpeg.exec(args);
    if (exitCode !== 0) {
      throw new Error(`El codificador devolvió código ${exitCode}`);
    }

    onStatus?.('Finalizando archivo...');
    const fileData = await ffmpeg.readFile(outputName);
    const bytes = fileData instanceof Uint8Array ? new Uint8Array(fileData) : new TextEncoder().encode(fileData);
    const outBlob = new Blob([bytes], {type: mimeType});
    const outUrl = URL.createObjectURL(outBlob);
    onProgress?.(100);

    return {
      blob: outBlob,
      url: outUrl,
      filename,
      mimeType,
    };
  } finally {
    ffmpeg.off('progress', progressHandler);
    try {
      await ffmpeg.deleteFile(inputName);
    } catch {
      // ignore cleanup error
    }
    try {
      await ffmpeg.deleteFile(outputName);
    } catch {
      // ignore cleanup error
    }
  }
}

export function triggerBlobDownload(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
