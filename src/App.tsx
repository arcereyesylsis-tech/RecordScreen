import {useCallback, useEffect, useRef, useState} from 'react';
import {ControlSidebar} from './components/ControlSidebar';
import {RecordingsView} from './components/RecordingsView';
import {ShortcutsModal} from './components/ShortcutsModal';
import {StudioStage} from './components/StudioStage';
import {type ActiveTab, TopBar} from './components/TopBar';
import {useMediaDevices} from './hooks/useMediaDevices';
import {useSpeechSubtitles} from './hooks/useSpeechSubtitles';
import type {
  AudioConfig,
  CameraOverlayConfig,
  CaptureMode,
  CropRect,
  ExportedVariant,
  OutputConfig,
  RecordingItem,
  RecordingState,
  SubtitleCue,
  SubtitleStyleConfig,
} from './types/studio';
import {generateRegularPolygonVertices} from './utils/maskPaths';
import {DEFAULT_SUBTITLE_STYLE} from './utils/subtitleRenderer';

function getSupportedRecorderMimeType(hasAudio: boolean): string {
  const candidates = hasAudio
    ? [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=h264,opus',
        'video/webm',
        'video/mp4',
      ]
    : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm;codecs=h264', 'video/webm', 'video/mp4'];

  for (const mime of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [captureMode, setCaptureMode] = useState<CaptureMode>('screen');
  const [isEditingCrop, setIsEditingCrop] = useState(false);
  const [cropAspectRatio, setCropAspectRatio] = useState<number | null>(null);
  const [cropRect, setCropRect] = useState<CropRect>({
    x: 0.1,
    y: 0.1,
    width: 0.8,
    height: 0.8,
  });

  const [cameraConfig, setCameraConfig] = useState<CameraOverlayConfig>({
    enabled: true,
    deviceId: '',
    mirror: true,
    shape: 'circle',
    cornerRadius: 18,
    customVertices: generateRegularPolygonVertices(5, 0, 1),
    polygonSides: 5,
    polygonRotation: 0,
    polygonInnerRadius: 1,
    x: 0.76,
    y: 0.56,
    widthRatio: 0.21,
    opacity: 1,
    borderWidth: 3,
    borderColor: '#ffffff',
  });

  const [audioConfig, setAudioConfig] = useState<AudioConfig>({
    systemEnabled: true,
    systemGain: 1,
    micEnabled: true,
    micDeviceId: '',
    micGain: 1,
  });

  const [outputConfig, setOutputConfig] = useState<OutputConfig>({
    resolution: 'source',
    fps: 30,
    countdownSeconds: 0,
  });

  const {
    cameras,
    microphones,
    screenStream,
    cameraStream,
    hasSystemAudioTrack,
    screenResolution,
    systemLevel,
    micLevel,
    mediaError,
    setMediaError,
    displayCaptureBlocked,
    refreshDevices,
    requestScreenShare,
    stopScreenShare,
    getMixedAudioTracks,
  } = useMediaDevices(cameraConfig.enabled, cameraConfig.deviceId, audioConfig);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const compositeStreamRef = useRef<MediaStream | null>(null);

  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [countdownValue, setCountdownValue] = useState<number | null>(null);

  const accumulatedMsRef = useRef(0);
  const segmentStartRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);

  const [recordings, setRecordings] = useState<RecordingItem[]>([]);
  const [selectedRecordingId, setSelectedRecordingId] = useState<string | null>(null);
  const [canvasAspect, setCanvasAspect] = useState<number>(16 / 9);
  const [subtitleConfig, setSubtitleConfig] = useState<SubtitleStyleConfig>(DEFAULT_SUBTITLE_STYLE);

  const getCurrentElapsedMs = useCallback(() => {
    return (
      accumulatedMsRef.current +
      (segmentStartRef.current !== null ? Date.now() - segmentStartRef.current : 0)
    );
  }, []);

  const {
    isSupported: speechSupported,
    isListening: isDictating,
    interimText: interimTranscript,
    speechError,
    cues: liveCues,
    testListening,
    setTestListening,
    resetCues,
    flushInterimOnStop,
  } = useSpeechSubtitles({
    enabled: subtitleConfig.enabled,
    language: subtitleConfig.language,
    micEnabled: audioConfig.micEnabled,
    recordingState,
    maxLines: subtitleConfig.maxLines,
    getElapsedMs: getCurrentElapsedMs,
  });

  // Sync default deviceIds once enumerated
  useEffect(() => {
    if (cameras.length > 0 && !cameraConfig.deviceId) {
      setCameraConfig((prev) => ({...prev, deviceId: cameras[0].deviceId}));
    }
  }, [cameras, cameraConfig.deviceId]);

  useEffect(() => {
    if (microphones.length > 0 && !audioConfig.micDeviceId) {
      setAudioConfig((prev) => ({...prev, micDeviceId: microphones[0].deviceId}));
    }
  }, [microphones, audioConfig.micDeviceId]);

  // Update elapsed recording timer accurately across pause/resume
  useEffect(() => {
    if (recordingState !== 'recording') return;
    const interval = window.setInterval(() => {
      if (segmentStartRef.current !== null) {
        setElapsedMs(accumulatedMsRef.current + (Date.now() - segmentStartRef.current));
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [recordingState]);

  const handleChangeCamera = useCallback((patch: Partial<CameraOverlayConfig>) => {
    setCameraConfig((prev) => ({...prev, ...patch}));
  }, []);

  const handleChangeAudio = useCallback((patch: Partial<AudioConfig>) => {
    setAudioConfig((prev) => ({...prev, ...patch}));
  }, []);

  const handleChangeOutput = useCallback((patch: Partial<OutputConfig>) => {
    setOutputConfig((prev) => ({...prev, ...patch}));
  }, []);

  const handleChangeSubtitleConfig = useCallback((patch: Partial<SubtitleStyleConfig>) => {
    setSubtitleConfig((prev) => ({...prev, ...patch}));
  }, []);

  const handleRequestScreen = useCallback(
    async (modeOverride?: CaptureMode) => {
      const targetMode = modeOverride ?? captureMode;
      if (modeOverride) {
        setCaptureMode(modeOverride);
      }
      const stream = await requestScreenShare(targetMode);
      if (stream && targetMode === 'area') {
        setIsEditingCrop(true);
      } else if (stream) {
        setIsEditingCrop(false);
      }
    },
    [captureMode, requestScreenShare]
  );

  const handleChangeCaptureMode = useCallback(
    (mode: CaptureMode) => {
      const prevMode = captureMode;
      setCaptureMode(mode);
      if (mode === 'area' && screenStream) {
        setIsEditingCrop(true);
        return;
      }
      if (mode !== 'area') {
        setIsEditingCrop(false);
      }
      if (!screenStream || mode !== prevMode) {
        void handleRequestScreen(mode);
      }
    },
    [captureMode, screenStream, handleRequestScreen]
  );

  const handleApplyCropPreset = useCallback(
    (ratio: number | null) => {
      setCropAspectRatio(ratio);
      if (ratio === null) {
        setCropRect({x: 0.1, y: 0.1, width: 0.8, height: 0.8});
        return;
      }
      const sw = screenResolution?.width || 1920;
      const sh = screenResolution?.height || 1080;
      const screenRatio = sw / sh;
      let width = 0.72;
      let height = (width * screenRatio) / ratio;
      if (height > 0.84) {
        height = 0.84;
        width = (height * ratio) / screenRatio;
      }
      setCropRect({
        x: Number(((1 - width) / 2).toFixed(4)),
        y: Number(((1 - height) / 2).toFixed(4)),
        width: Number(width.toFixed(4)),
        height: Number(height.toFixed(4)),
      });
    },
    [screenResolution]
  );

  const beginMediaRecorder = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsEditingCrop(false);
    resetCues();
    const videoStream = canvas.captureStream(outputConfig.fps);
    const audioTracks = getMixedAudioTracks();
    const hasAudio = audioTracks.length > 0;
    const combinedTracks = [...videoStream.getVideoTracks(), ...audioTracks];
    const combinedStream = new MediaStream(combinedTracks);
    compositeStreamRef.current = combinedStream;

    const mimeType = getSupportedRecorderMimeType(hasAudio);
    const recorder = new MediaRecorder(combinedStream, {
      ...(mimeType ? {mimeType} : {}),
      videoBitsPerSecond: outputConfig.resolution === '720p' ? 4_500_000 : 8_000_000,
    });

    chunksRef.current = [];
    accumulatedMsRef.current = 0;
    segmentStartRef.current = Date.now();
    setElapsedMs(0);

    const captureWidth = canvas.width;
    const captureHeight = canvas.height;
    const styleSnapshot: SubtitleStyleConfig = {...subtitleConfig};

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const finalDuration =
        accumulatedMsRef.current +
        (segmentStartRef.current !== null ? Date.now() - segmentStartRef.current : 0);

      const finalSubtitles = flushInterimOnStop(finalDuration);
      const finalMime = recorder.mimeType || mimeType || 'video/webm';
      const blob = new Blob(chunksRef.current, {type: finalMime});
      const url = URL.createObjectURL(blob);
      const id = `rec_${Date.now()}`;

      setRecordings((prev) => {
        const nextIndex = prev.length + 1;
        const item: RecordingItem = {
          id,
          name: `Grabación ${nextIndex}`,
          blob,
          url,
          mimeType: finalMime,
          durationMs: finalDuration,
          width: captureWidth,
          height: captureHeight,
          hasAudio,
          createdAt: Date.now(),
          sizeBytes: blob.size,
          subtitles: finalSubtitles,
          subtitleStyle: styleSnapshot,
          exportedCache: {},
        };
        return [item, ...prev];
      });
      setSelectedRecordingId(id);
      setActiveTab('recordings');

      compositeStreamRef.current?.getTracks().forEach((t) => t.stop());
      compositeStreamRef.current = null;
      mediaRecorderRef.current = null;
      segmentStartRef.current = null;
      accumulatedMsRef.current = 0;
      setRecordingState('idle');
    };

    mediaRecorderRef.current = recorder;
    recorder.start(400);
    setRecordingState('recording');
  }, [
    getMixedAudioTracks,
    outputConfig.fps,
    outputConfig.resolution,
    resetCues,
    flushInterimOnStop,
    subtitleConfig,
  ]);

  const startedWithScreenRef = useRef(false);

  const handleStartRecording = useCallback(() => {
    if ((!screenStream && !cameraStream) || recordingState !== 'idle') return;
    setIsEditingCrop(false);
    startedWithScreenRef.current = Boolean(screenStream);

    if (outputConfig.countdownSeconds === 0) {
      beginMediaRecorder();
      return;
    }

    let remaining: number = outputConfig.countdownSeconds;
    setCountdownValue(remaining);
    setRecordingState('countdown');

    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (countdownTimerRef.current !== null) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdownValue(null);
        beginMediaRecorder();
      } else {
        setCountdownValue(remaining);
      }
    }, 1000);
  }, [screenStream, cameraStream, recordingState, outputConfig.countdownSeconds, beginMediaRecorder]);

  const handlePauseRecording = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (!rec || rec.state !== 'recording') return;
    rec.pause();
    if (segmentStartRef.current !== null) {
      accumulatedMsRef.current += Date.now() - segmentStartRef.current;
      segmentStartRef.current = null;
    }
    setElapsedMs(accumulatedMsRef.current);
    setRecordingState('paused');
  }, []);

  const handleResumeRecording = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (!rec || rec.state !== 'paused') return;
    rec.resume();
    segmentStartRef.current = Date.now();
    setRecordingState('recording');
  }, []);

  const handleStopRecording = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
      setCountdownValue(null);
      setRecordingState('idle');
      return;
    }
    const rec = mediaRecorderRef.current;
    if (!rec || rec.state === 'inactive') return;
    rec.stop();
  }, []);

  // Automatically finalize recording if user terminates screen share from browser bar
  useEffect(() => {
    if (
      startedWithScreenRef.current &&
      !screenStream &&
      (recordingState === 'recording' || recordingState === 'paused')
    ) {
      handleStopRecording();
    }
  }, [screenStream, recordingState, handleStopRecording]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'r') {
        if (recordingState === 'recording' || recordingState === 'paused') {
          handleStopRecording();
        } else if ((screenStream || cameraStream) && recordingState === 'idle') {
          handleStartRecording();
        }
      } else if (key === 'p') {
        if (recordingState === 'recording') handlePauseRecording();
        else if (recordingState === 'paused') handleResumeRecording();
      } else if (key === 'c') {
        setCameraConfig((prev) => ({...prev, enabled: !prev.enabled}));
      } else if (key === 'm') {
        setAudioConfig((prev) => ({...prev, micEnabled: !prev.micEnabled}));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    recordingState,
    screenStream,
    cameraStream,
    handleStartRecording,
    handleStopRecording,
    handlePauseRecording,
    handleResumeRecording,
  ]);

  const handleDeleteRecording = useCallback((id: string) => {
    setRecordings((prev) => {
      const target = prev.find((r) => r.id === id);
      if (target) {
        URL.revokeObjectURL(target.url);
        Object.values(target.exportedCache).forEach((v) => {
          if (v?.url) URL.revokeObjectURL(v.url);
        });
      }
      const filtered = prev.filter((r) => r.id !== id);
      return filtered;
    });
    setSelectedRecordingId((prevId) => (prevId === id ? null : prevId));
  }, []);

  const handleRenameRecording = useCallback((id: string, name: string) => {
    setRecordings((prev) => prev.map((r) => (r.id === id ? {...r, name} : r)));
  }, []);

  const handleSaveExportedVariant = useCallback(
    (id: string, cacheKey: string, variant: ExportedVariant) => {
      setRecordings((prev) =>
        prev.map((r) =>
          r.id === id ? {...r, exportedCache: {...r.exportedCache, [cacheKey]: variant}} : r
        )
      );
    },
    []
  );

  const handleUpdateSubtitles = useCallback((id: string, cues: SubtitleCue[]) => {
    setRecordings((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        Object.entries(r.exportedCache).forEach(([key, val]) => {
          if (key.includes('subs=1') && val?.url) {
            URL.revokeObjectURL(val.url);
          }
        });
        const keptCache: Partial<Record<string, ExportedVariant>> = {};
        Object.entries(r.exportedCache).forEach(([key, val]) => {
          if (!key.includes('subs=1') && val) keptCache[key] = val;
        });
        return {...r, subtitles: cues, exportedCache: keptCache};
      })
    );
  }, []);

  const handleUpdateSubtitleStyle = useCallback(
    (id: string, patch: Partial<SubtitleStyleConfig>) => {
      setRecordings((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r;
          Object.entries(r.exportedCache).forEach(([key, val]) => {
            if (key.includes('subs=1') && val?.url) {
              URL.revokeObjectURL(val.url);
            }
          });
          const keptCache: Partial<Record<string, ExportedVariant>> = {};
          Object.entries(r.exportedCache).forEach(([key, val]) => {
            if (!key.includes('subs=1') && val) keptCache[key] = val;
          });
          return {
            ...r,
            subtitleStyle: {...r.subtitleStyle, ...patch},
            exportedCache: keptCache,
          };
        })
      );
    },
    []
  );

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0B0D12] text-[#F3F4F6] overflow-hidden">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        recordingsCount={recordings.length}
        recordingState={recordingState}
        canRecord={Boolean(screenStream || cameraStream)}
        onStartOrStop={() => {
          if (recordingState === 'recording' || recordingState === 'paused') {
            handleStopRecording();
          } else {
            setActiveTab('studio');
            handleStartRecording();
          }
        }}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      {activeTab === 'studio' ? (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          <ControlSidebar
            captureMode={captureMode}
            onChangeCaptureMode={handleChangeCaptureMode}
            hasScreenShare={Boolean(screenStream)}
            displayCaptureBlocked={displayCaptureBlocked}
            screenResolution={screenResolution}
            onRequestScreenShare={(mode) => handleRequestScreen(mode)}
            onStopScreenShare={stopScreenShare}
            isEditingCrop={isEditingCrop}
            onToggleEditCrop={() => setIsEditingCrop((v) => !v)}
            cropRect={cropRect}
            onApplyCropPreset={handleApplyCropPreset}
            cameras={cameras}
            microphones={microphones}
            onRefreshDevices={refreshDevices}
            cameraConfig={cameraConfig}
            onChangeCamera={handleChangeCamera}
            audioConfig={audioConfig}
            onChangeAudio={handleChangeAudio}
            hasSystemAudioTrack={hasSystemAudioTrack}
            systemLevel={systemLevel}
            micLevel={micLevel}
            outputConfig={outputConfig}
            onChangeOutput={handleChangeOutput}
            recordingState={recordingState}
            canvasAspect={canvasAspect}
            subtitleConfig={subtitleConfig}
            onChangeSubtitleConfig={handleChangeSubtitleConfig}
            speechSupported={speechSupported}
            isDictating={isDictating}
            interimTranscript={interimTranscript}
            speechError={speechError}
            testDictation={testListening}
            onToggleTestDictation={() => setTestListening((v) => !v)}
          />

          <StudioStage
            screenStream={screenStream}
            cameraStream={cameraStream}
            captureMode={captureMode}
            isEditingCrop={isEditingCrop}
            onFinishEditCrop={() => setIsEditingCrop(false)}
            onStartEditCrop={() => setIsEditingCrop(true)}
            cropRect={cropRect}
            cropAspectRatio={cropAspectRatio}
            onChangeCropRect={setCropRect}
            cameraConfig={cameraConfig}
            onChangeCamera={handleChangeCamera}
            outputConfig={outputConfig}
            recordingState={recordingState}
            elapsedMs={elapsedMs}
            countdownValue={countdownValue}
            hasSystemAudioTrack={hasSystemAudioTrack}
            micEnabled={audioConfig.micEnabled}
            systemAudioEnabled={audioConfig.systemEnabled}
            onRequestScreenShare={(mode) => handleRequestScreen(mode)}
            displayCaptureBlocked={displayCaptureBlocked}
            onStartRecording={handleStartRecording}
            onPauseRecording={handlePauseRecording}
            onResumeRecording={handleResumeRecording}
            onStopRecording={handleStopRecording}
            canvasRef={canvasRef}
            mediaError={mediaError}
            onDismissError={() => setMediaError(null)}
            onCanvasAspectChange={setCanvasAspect}
            subtitleConfig={subtitleConfig}
            onChangeSubtitleConfig={handleChangeSubtitleConfig}
            interimTranscript={interimTranscript}
            lastCueText={liveCues[liveCues.length - 1]?.text || ''}
            isDictating={isDictating}
            subtitleCount={liveCues.length}
          />
        </div>
      ) : (
        <RecordingsView
          recordings={recordings}
          selectedId={selectedRecordingId}
          onSelectRecording={setSelectedRecordingId}
          onDeleteRecording={handleDeleteRecording}
          onRenameRecording={handleRenameRecording}
          onUpdateSubtitles={handleUpdateSubtitles}
          onUpdateSubtitleStyle={handleUpdateSubtitleStyle}
          onSaveExportedVariant={handleSaveExportedVariant}
          onBackToStudio={() => setActiveTab('studio')}
        />
      )}

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
