import {FFmpeg} from '@ffmpeg/ffmpeg';
import {fetchFile, toBlobURL} from '@ffmpeg/util';
import type {ExportFormat, ExportQuality, ExportScale, RecordingItem} from '../types/studio';
import {renderSubtitleAtTime} from './subtitleRenderer';

let ffmpegInstance: FFmpeg | null = null;
let ffmpegLoadPromise: Promise<FFmpeg> | null = null;

export function isFFmpegLoaded(): boolean {
  return Boolean(ffmpegInstance && ffmpegInstance.loaded);
}

export function cancelActiveExport(): void {
  if (ffmpegInstance) {
    try {
      ffmpegInstance.terminate();
    } catch {
      // ignore
    }
    ffmpegInstance = null;
  }
  ffmpegLoadPromise = null;
}

async function getFFmpeg(onStatus?: (msg: string) => void): Promise<FFmpeg> {
  if (ffmpegInstance && ffmpegInstance.loaded) {
    return ffmpegInstance;
  }
  if (ffmpegLoadPromise) {
    return ffmpegLoadPromise;
  }

  ffmpegLoadPromise = (async () => {
    onStatus?.('Descargando motor de conversión (~32 MB, solo la primera vez)...');
    const instance = new FFmpeg();
    const base = document.baseURI;
    const coreURL = await toBlobURL(new URL('ffmpeg/ffmpeg-core.js', base).href, 'text/javascript');
    const wasmURL = await toBlobURL(new URL('ffmpeg/ffmpeg-core.wasm', base).href, 'application/wasm');

    onStatus?.('Inicializando codificador multimedia...');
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
  includeSubtitles?: boolean;
  signal?: AbortSignal;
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

export function getNativeFormat(mimeType: string): ExportFormat {
  return mimeType.toLowerCase().includes('mp4') ? 'mp4' : 'webm';
}

export function needsTranscoding(
  recording: RecordingItem,
  format: ExportFormat,
  quality: ExportQuality,
  scale: ExportScale,
  includeSubtitles = false
): boolean {
  if (includeSubtitles && recording.subtitles.length > 0) {
    return true;
  }
  const nativeFmt = getNativeFormat(recording.mimeType);
  return !(scale === 'original' && quality === 'high' && format === nativeFmt);
}

function formatApproxRange(minSec: number, maxSec: number): string {
  if (maxSec < 60) {
    return `~${Math.max(1, Math.round(minSec))}–${Math.max(2, Math.round(maxSec))} segundos`;
  }
  const minM = Math.max(1, Math.round(minSec / 60));
  const maxM = Math.max(minM, Math.ceil(maxSec / 60));
  return minM === maxM ? `~${minM} min` : `~${minM}–${maxM} min`;
}

export function estimateConversionTime(
  recording: RecordingItem,
  format: ExportFormat,
  quality: ExportQuality,
  scale: ExportScale,
  includeSubtitles = false
): {required: boolean; isRemuxOnly: boolean; hasSubtitlesBurn: boolean; text: string} {
  const hasSubs = includeSubtitles && recording.subtitles.length > 0;
  if (!needsTranscoding(recording, format, quality, scale, hasSubs)) {
    return {required: false, isRemuxOnly: false, hasSubtitlesBurn: false, text: 'Inmediata (0 s)'};
  }

  const durationSec = Math.max(2, recording.durationMs / 1000);
  const nativeFmt = getNativeFormat(recording.mimeType);
  const burnedMime = hasSubs ? getPreferredBurnMimeType(recording.hasAudio) : '';
  const intermediateFmt: ExportFormat = hasSubs ? getNativeFormat(burnedMime || 'video/webm') : nativeFmt;
  const needsFfmpeg =
    !(scale === 'original' && quality === 'high' && format === intermediateFmt);

  const burnMin = hasSubs ? durationSec : 0;
  const burnMax = hasSubs ? durationSec + 2 : 0;

  if (!needsFfmpeg && hasSubs) {
    return {
      required: true,
      isRemuxOnly: false,
      hasSubtitlesBurn: true,
      text: formatApproxRange(burnMin, burnMax),
    };
  }

  const engineStartup = isFFmpegLoaded() ? 0 : 6;
  if (format === 'mkv' && scale === 'original') {
    return {
      required: true,
      isRemuxOnly: !hasSubs,
      hasSubtitlesBurn: hasSubs,
      text: formatApproxRange(burnMin + 2 + engineStartup, burnMax + 5 + engineStartup),
    };
  }

  const pixels = recording.width * recording.height;
  const resFactor =
    scale === '480p'
      ? 0.45
      : scale === '720p'
      ? 0.7
      : pixels > 1920 * 1080
      ? 1.5
      : pixels >= 1280 * 720
      ? 1.0
      : 0.7;

  const codecSpeed =
    format === 'gif'
      ? [0.7, 1.3]
      : format === 'webm'
      ? [1.5, 2.8]
      : [2.0, 3.6]; // mp4 / mov libx264 in single-thread WASM

  const qualityFactor = quality === 'compact' ? 0.75 : quality === 'medium' ? 0.9 : 1.0;

  const minSec = burnMin + durationSec * codecSpeed[0] * resFactor * qualityFactor + engineStartup;
  const maxSec = burnMax + durationSec * codecSpeed[1] * resFactor * qualityFactor + engineStartup + 3;

  return {
    required: true,
    isRemuxOnly: false,
    hasSubtitlesBurn: hasSubs,
    text: formatApproxRange(minSec, maxSec),
  };
}

function getPreferredBurnMimeType(hasAudio: boolean): string {
  const candidates = hasAudio
    ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  for (const m of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) return m;
  }
  return '';
}

async function burnSubtitlesIntoVideo(
  recording: RecordingItem,
  progressStart: number,
  progressEnd: number,
  onProgress?: (percent: number) => void,
  onStatus?: (status: string) => void,
  signal?: AbortSignal
): Promise<{blob: Blob; mimeType: string}> {
  if (signal?.aborted) {
    throw new DOMException('Exportación cancelada', 'AbortError');
  }

  onStatus?.('Cargando fuentes e incrustando subtítulos...');
  try {
    await document.fonts.ready;
  } catch {
    // ignore font ready timeout
  }

  const video = document.createElement('video');
  video.src = recording.url;
  video.playsInline = true;
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';

  await new Promise<void>((resolve, reject) => {
    const onLoaded = () => {
      cleanup();
      resolve();
    };
    const onErr = () => {
      cleanup();
      reject(new Error('No se pudo leer el vídeo para incrustar los subtítulos.'));
    };
    const cleanup = () => {
      video.removeEventListener('loadedmetadata', onLoaded);
      video.removeEventListener('error', onErr);
    };
    video.addEventListener('loadedmetadata', onLoaded);
    video.addEventListener('error', onErr);
  });

  const width = Math.max(2, Math.round((video.videoWidth || recording.width) / 2) * 2);
  const height = Math.max(2, Math.round((video.videoHeight || recording.height) / 2) * 2);
  const durationSec = Number.isFinite(video.duration) && video.duration > 0
    ? video.duration
    : Math.max(1, recording.durationMs / 1000);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo de exportación.');
  }

  let audioCtx: AudioContext | null = null;
  let audioTracks: MediaStreamTrack[] = [];
  if (recording.hasAudio) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }
    const source = audioCtx.createMediaElementSource(video);
    const dest = audioCtx.createMediaStreamDestination();
    source.connect(dest);
    audioTracks = dest.stream.getAudioTracks();
  }

  const canvasStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...audioTracks,
  ]);

  const mimeType = getPreferredBurnMimeType(audioTracks.length > 0);
  const recorder = new MediaRecorder(combinedStream, {
    ...(mimeType ? {mimeType} : {}),
    videoBitsPerSecond: 8_000_000,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  let rafId = 0;
  let worker: Worker | null = null;
  let finished = false;

  const drawCurrent = () => {
    if (video.readyState >= 2) {
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(video, 0, 0, width, height);
      renderSubtitleAtTime(
        ctx,
        recording.subtitles,
        recording.subtitleStyle,
        video.currentTime * 1000,
        width,
        height
      );
      const ratio = Math.max(0, Math.min(1, video.currentTime / durationSec));
      const pct = Math.round(progressStart + ratio * (progressEnd - progressStart));
      onProgress?.(pct);
    }
  };

  return await new Promise<{blob: Blob; mimeType: string}>((resolve, reject) => {
    const cleanup = () => {
      finished = true;
      cancelAnimationFrame(rafId);
      if (worker) {
        worker.postMessage('stop');
        worker.terminate();
        worker = null;
      }
      combinedStream.getTracks().forEach((t) => t.stop());
      video.pause();
      video.removeAttribute('src');
      video.load();
      audioCtx?.close().catch(() => {});
      signal?.removeEventListener('abort', handleAbort);
    };

    const handleAbort = () => {
      if (finished) return;
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        // ignore
      }
      cleanup();
      reject(new DOMException('Exportación cancelada', 'AbortError'));
    };

    signal?.addEventListener('abort', handleAbort);

    recorder.onstop = () => {
      if (signal?.aborted) return;
      const finalMime = recorder.mimeType || mimeType || 'video/webm';
      const outBlob = new Blob(chunks, {type: finalMime});
      cleanup();
      resolve({blob: outBlob, mimeType: finalMime});
    };

    recorder.onerror = () => {
      cleanup();
      reject(new Error('Error durante el renderizado de subtítulos.'));
    };

    video.onended = () => {
      drawCurrent();
      setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, 150);
    };

    const loop = () => {
      if (finished || video.ended) return;
      drawCurrent();
      rafId = requestAnimationFrame(loop);
    };

    const workerBlob = new Blob(
      [
        `let id = setInterval(() => postMessage('tick'), 33); self.onmessage = (e) => { if (e.data === 'stop') clearInterval(id); };`,
      ],
      {type: 'application/javascript'}
    );
    const workerUrl = URL.createObjectURL(workerBlob);
    worker = new Worker(workerUrl);
    worker.onmessage = () => {
      if (!finished && document.hidden) drawCurrent();
    };
    URL.revokeObjectURL(workerUrl);

    video.currentTime = 0;
    drawCurrent();
    recorder.start(300);
    video
      .play()
      .then(() => {
        rafId = requestAnimationFrame(loop);
      })
      .catch((err) => {
        cleanup();
        reject(err instanceof Error ? err : new Error('No se pudo reproducir el vídeo para exportar.'));
      });
  });
}

export async function exportRecording(
  recording: RecordingItem,
  options: ExportOptions
): Promise<ExportResult> {
  const {
    format,
    quality,
    scale,
    includeSubtitles = false,
    signal,
    onProgress,
    onStatus,
  } = options;
  const baseName = sanitizeBaseName(recording.name);
  const filename = `${baseName}.${format}`;
  const mimeType = MIME_MAP[format];

  const shouldBurnSubs = includeSubtitles && recording.subtitles.length > 0;
  const nativeFmt = getNativeFormat(recording.mimeType);
  const predictedBurnFmt: ExportFormat = shouldBurnSubs
    ? getNativeFormat(getPreferredBurnMimeType(recording.hasAudio) || 'video/webm')
    : nativeFmt;
  const predictedNeedsFfmpeg = !(
    scale === 'original' &&
    quality === 'high' &&
    format === predictedBurnFmt
  );

  if (!shouldBurnSubs && !predictedNeedsFfmpeg) {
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

  let sourceBlob = recording.blob;
  let sourceMime = recording.mimeType;

  if (shouldBurnSubs) {
    const burnMaxProgress = predictedNeedsFfmpeg ? 55 : 99;
    const burned = await burnSubtitlesIntoVideo(
      recording,
      2,
      burnMaxProgress,
      onProgress,
      onStatus,
      signal
    );
    sourceBlob = burned.blob;
    sourceMime = burned.mimeType;

    const actualBurnFmt = getNativeFormat(sourceMime);
    const stillNeedsFfmpeg = !(
      scale === 'original' &&
      quality === 'high' &&
      format === actualBurnFmt
    );

    if (!stillNeedsFfmpeg) {
      onStatus?.('Finalizando archivo con subtítulos...');
      onProgress?.(100);
      const url = URL.createObjectURL(sourceBlob);
      return {
        blob: sourceBlob,
        url,
        filename,
        mimeType: sourceMime,
      };
    }
  }

  if (signal?.aborted) {
    throw new DOMException('Exportación cancelada', 'AbortError');
  }

  const isSourceMp4 = sourceMime.includes('mp4');
  const isSourceWebm = sourceMime.includes('webm');
  const ffmpegBaseProgress = shouldBurnSubs ? 55 : 4;

  const ffmpeg = await getFFmpeg(onStatus);
  const inputExt = isSourceMp4 ? 'mp4' : 'webm';
  const inputName = `input_${recording.id}.${inputExt}`;
  const outputName = `output_${recording.id}.${format}`;

  const progressHandler = ({progress}: {progress: number}) => {
    const scaled = ffmpegBaseProgress + progress * (99 - ffmpegBaseProgress);
    const pct = Math.max(ffmpegBaseProgress, Math.min(99, Math.round(scaled)));
    onProgress?.(pct);
  };

  ffmpeg.on('progress', progressHandler);

  try {
    onStatus?.('Preparando pista para conversión...');
    onProgress?.(ffmpegBaseProgress);
    await ffmpeg.writeFile(inputName, await fetchFile(sourceBlob));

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
      if (isSourceWebm && scale === 'original' && quality === 'high') {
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
