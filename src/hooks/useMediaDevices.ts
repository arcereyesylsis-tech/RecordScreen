import {useCallback, useEffect, useRef, useState} from 'react';
import type {AudioConfig, CaptureMode} from '../types/studio';

export interface MediaDeviceOption {
  deviceId: string;
  label: string;
}

export function useMediaDevices(
  cameraEnabled: boolean,
  cameraDeviceId: string,
  audioConfig: AudioConfig
) {
  const [cameras, setCameras] = useState<MediaDeviceOption[]>([]);
  const [microphones, setMicrophones] = useState<MediaDeviceOption[]>([]);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [micStream, setMicStream] = useState<MediaStream | null>(null);

  const [hasSystemAudioTrack, setHasSystemAudioTrack] = useState(false);
  const [screenResolution, setScreenResolution] = useState<{width: number; height: number} | null>(
    null
  );
  const [systemLevel, setSystemLevel] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [displayCaptureBlocked, setDisplayCaptureBlocked] = useState<boolean>(() => {
    try {
      const doc = document as Document & {
        featurePolicy?: {allowsFeature?: (feature: string) => boolean};
        permissionsPolicy?: {allowsFeature?: (feature: string) => boolean};
      };
      const checker = doc.permissionsPolicy?.allowsFeature || doc.featurePolicy?.allowsFeature;
      if (typeof checker === 'function') {
        return !checker.call(doc.permissionsPolicy || doc.featurePolicy, 'display-capture');
      }
    } catch {
      // ignore
    }
    return false;
  });

  const audioCtxRef = useRef<AudioContext | null>(null);
  const destNodeRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const systemGainNodeRef = useRef<GainNode | null>(null);
  const micGainNodeRef = useRef<GainNode | null>(null);
  const systemSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const systemAnalyserRef = useRef<AnalyserNode | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);

  const ensureAudioPipeline = useCallback(() => {
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      const ctx = new Ctx();
      const dest = ctx.createMediaStreamDestination();

      const sysGain = ctx.createGain();
      const sysAnalyser = ctx.createAnalyser();
      sysAnalyser.fftSize = 256;
      sysGain.connect(sysAnalyser);
      sysGain.connect(dest);

      const mGain = ctx.createGain();
      const mAnalyser = ctx.createAnalyser();
      mAnalyser.fftSize = 256;
      mGain.connect(mAnalyser);
      mGain.connect(dest);

      audioCtxRef.current = ctx;
      destNodeRef.current = dest;
      systemGainNodeRef.current = sysGain;
      micGainNodeRef.current = mGain;
      systemAnalyserRef.current = sysAnalyser;
      micAnalyserRef.current = mAnalyser;
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = all
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Cámara ${idx + 1}`,
        }));
      const audioInputs = all
        .filter((d) => d.kind === 'audioinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Micrófono ${idx + 1}`,
        }));
      setCameras(videoInputs);
      setMicrophones(audioInputs);
    } catch {
      // Ignored until permissions are granted
    }
  }, []);

  useEffect(() => {
    refreshDevices();
    navigator.mediaDevices?.addEventListener?.('devicechange', refreshDevices);
    return () => {
      navigator.mediaDevices?.removeEventListener?.('devicechange', refreshDevices);
    };
  }, [refreshDevices]);

  // Manage camera stream
  useEffect(() => {
    let cancelled = false;
    let localStream: MediaStream | null = null;

    if (!cameraEnabled) {
      setCameraStream((prev) => {
        prev?.getTracks().forEach((t) => t.stop());
        return null;
      });
      return;
    }

    const startCam = async () => {
      try {
        setMediaError(null);
        const constraints: MediaStreamConstraints = {
          video: {
            deviceId: cameraDeviceId ? {exact: cameraDeviceId} : undefined,
            width: {ideal: 1280},
            height: {ideal: 720},
            frameRate: {ideal: 30},
          },
          audio: false,
        };
        localStream = await navigator.mediaDevices.getUserMedia(constraints);
        if (cancelled) {
          localStream.getTracks().forEach((t) => t.stop());
          return;
        }
        setCameraStream((prev) => {
          prev?.getTracks().forEach((t) => t.stop());
          return localStream;
        });
        await refreshDevices();
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof Error && err.name === 'NotAllowedError'
              ? 'Permiso de cámara denegado. Habilita el acceso a la cámara en tu navegador.'
              : 'No se pudo acceder a la cámara seleccionada.';
          setMediaError(msg);
          setCameraStream(null);
        }
      }
    };

    startCam();

    return () => {
      cancelled = true;
    };
  }, [cameraEnabled, cameraDeviceId, refreshDevices]);

  // Manage microphone stream
  useEffect(() => {
    let cancelled = false;
    let localStream: MediaStream | null = null;

    if (!audioConfig.micEnabled) {
      if (micSourceRef.current) {
        micSourceRef.current.disconnect();
        micSourceRef.current = null;
      }
      setMicStream((prev) => {
        prev?.getTracks().forEach((t) => t.stop());
        return null;
      });
      setMicLevel(0);
      return;
    }

    const startMic = async () => {
      try {
        setMediaError(null);
        localStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: audioConfig.micDeviceId ? {exact: audioConfig.micDeviceId} : undefined,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });
        if (cancelled) {
          localStream.getTracks().forEach((t) => t.stop());
          return;
        }

        const ctx = ensureAudioPipeline();
        if (micSourceRef.current) {
          micSourceRef.current.disconnect();
        }
        const source = ctx.createMediaStreamSource(localStream);
        if (micGainNodeRef.current) {
          source.connect(micGainNodeRef.current);
          micGainNodeRef.current.gain.value = audioConfig.micGain;
        }
        micSourceRef.current = source;

        setMicStream((prev) => {
          prev?.getTracks().forEach((t) => t.stop());
          return localStream;
        });
        await refreshDevices();
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof Error && err.name === 'NotAllowedError'
              ? 'Permiso de micrófono denegado. Habilita el acceso en tu navegador.'
              : 'No se pudo iniciar el micrófono seleccionado.';
          setMediaError(msg);
          setMicStream(null);
        }
      }
    };

    startMic();

    return () => {
      cancelled = true;
    };
  }, [audioConfig.micEnabled, audioConfig.micDeviceId, ensureAudioPipeline, refreshDevices]);

  // Update real-time gains
  useEffect(() => {
    if (systemGainNodeRef.current && audioCtxRef.current) {
      systemGainNodeRef.current.gain.setTargetAtTime(
        audioConfig.systemEnabled && hasSystemAudioTrack ? audioConfig.systemGain : 0,
        audioCtxRef.current.currentTime,
        0.02
      );
    }
  }, [audioConfig.systemEnabled, audioConfig.systemGain, hasSystemAudioTrack]);

  useEffect(() => {
    if (micGainNodeRef.current && audioCtxRef.current) {
      micGainNodeRef.current.gain.setTargetAtTime(
        audioConfig.micEnabled ? audioConfig.micGain : 0,
        audioCtxRef.current.currentTime,
        0.02
      );
    }
  }, [audioConfig.micEnabled, audioConfig.micGain]);

  // VU meter polling
  useEffect(() => {
    let rafId = 0;
    const sysBuf = new Uint8Array(128);
    const micBuf = new Uint8Array(128);

    const computeLevel = (analyser: AnalyserNode | null, buf: Uint8Array<ArrayBuffer>): number => {
      if (!analyser) return 0;
      analyser.getByteFrequencyData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) {
        sum += buf[i];
      }
      const avg = sum / buf.length;
      return Math.min(1, avg / 95);
    };

    const tick = () => {
      setSystemLevel(
        audioConfig.systemEnabled && hasSystemAudioTrack
          ? computeLevel(systemAnalyserRef.current, sysBuf)
          : 0
      );
      setMicLevel(audioConfig.micEnabled && micStream ? computeLevel(micAnalyserRef.current, micBuf) : 0);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [audioConfig.systemEnabled, audioConfig.micEnabled, hasSystemAudioTrack, micStream]);

  const stopScreenShare = useCallback(() => {
    if (systemSourceRef.current) {
      systemSourceRef.current.disconnect();
      systemSourceRef.current = null;
    }
    setScreenStream((prev) => {
      prev?.getTracks().forEach((t) => t.stop());
      return null;
    });
    setHasSystemAudioTrack(false);
    setScreenResolution(null);
  }, []);

  const requestScreenShare = useCallback(
    async (mode: CaptureMode) => {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        setDisplayCaptureBlocked(true);
        setMediaError(
          'Tu navegador no admite la captura de pantalla en este contexto. Abre la aplicación en una pestaña nueva.'
        );
        return null;
      }

      const startedAt = performance.now();
      try {
        setMediaError(null);
        const displaySurface =
          mode === 'window' ? 'window' : mode === 'screen' ? 'monitor' : undefined;

        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getDisplayMedia({
            video: displaySurface
              ? ({
                  displaySurface,
                  frameRate: {ideal: 60},
                } as MediaTrackConstraints)
              : {frameRate: {ideal: 60}},
            audio: audioConfig.systemEnabled,
          });
        } catch (primaryErr) {
          // If the user explicitly cancelled or policy blocked, don't retry
          if (primaryErr instanceof Error && primaryErr.name === 'NotAllowedError') {
            throw primaryErr;
          }
          // Retry with minimal standard constraints (for browsers that reject displaySurface/frameRate)
          stream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: audioConfig.systemEnabled,
          });
        }

        setDisplayCaptureBlocked(false);

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          const settings = videoTrack.getSettings();
          if (settings.width && settings.height) {
            setScreenResolution({width: settings.width, height: settings.height});
          }
          videoTrack.onended = () => {
            stopScreenShare();
          };
        }

        const audioTracks = stream.getAudioTracks();
        const hasAudio = audioTracks.length > 0;
        setHasSystemAudioTrack(hasAudio);

        if (systemSourceRef.current) {
          systemSourceRef.current.disconnect();
          systemSourceRef.current = null;
        }

        if (hasAudio) {
          const ctx = ensureAudioPipeline();
          const audioOnlyStream = new MediaStream(audioTracks);
          const source = ctx.createMediaStreamSource(audioOnlyStream);
          if (systemGainNodeRef.current) {
            source.connect(systemGainNodeRef.current);
            systemGainNodeRef.current.gain.value = audioConfig.systemEnabled
              ? audioConfig.systemGain
              : 0;
          }
          systemSourceRef.current = source;
        }

        setScreenStream((prev) => {
          prev?.getTracks().forEach((t) => t.stop());
          return stream;
        });

        return stream;
      } catch (err) {
        const elapsed = performance.now() - startedAt;
        const message = err instanceof Error ? err.message.toLowerCase() : '';
        const name = err instanceof Error ? err.name : '';

        const isPolicyBlocked =
          message.includes('policy') ||
          message.includes('disallowed') ||
          message.includes('permission') ||
          (name === 'NotAllowedError' && elapsed < 150);

        if (isPolicyBlocked) {
          setDisplayCaptureBlocked(true);
          setMediaError(
            'El marco integrado (iframe) restringe la captura de pantalla. Ábrelo en una pestaña independiente para elegir pantalla, ventana o área.'
          );
          return null;
        }

        if (name === 'NotAllowedError' || name === 'AbortError') {
          // User closed the browser picker dialog manually
          return null;
        }

        setMediaError('No se pudo capturar la pantalla o ventana seleccionada.');
        return null;
      }
    },
    [audioConfig.systemEnabled, audioConfig.systemGain, ensureAudioPipeline, stopScreenShare]
  );

  const getMixedAudioTracks = useCallback((): MediaStreamTrack[] => {
    const hasSys = audioConfig.systemEnabled && hasSystemAudioTrack;
    const hasMic = audioConfig.micEnabled && Boolean(micStream);
    if (!hasSys && !hasMic) return [];
    ensureAudioPipeline();
    return destNodeRef.current ? destNodeRef.current.stream.getAudioTracks() : [];
  }, [audioConfig.systemEnabled, audioConfig.micEnabled, hasSystemAudioTrack, micStream, ensureAudioPipeline]);

  // Cleanup all streams on unmount
  useEffect(() => {
    return () => {
      screenStream?.getTracks().forEach((t) => t.stop());
      cameraStream?.getTracks().forEach((t) => t.stop());
      micStream?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    cameras,
    microphones,
    screenStream,
    cameraStream,
    micStream,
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
  };
}
