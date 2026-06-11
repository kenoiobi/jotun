"use client";

import AudioMotionAnalyzer, { type AnalyzerBarData } from "audiomotion-analyzer";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { EqEngine } from "@/lib/eq/eq-engine";
import {
  loadBypass,
  loadEqProfile,
  loadSongTier,
  saveBypass,
  saveEqProfile,
  saveSongTier,
} from "@/lib/eq/eq-storage";
import { EQ_TIER_MODE, type EqTier } from "@/lib/eq/types";
import { patchPlayerSession } from "@/lib/player-session-storage";
import { prepareTrack, saveSongVolume, streamUrl, type Track } from "@/lib/api";
import { clampVolume, DEFAULT_VOLUME, resolveVolume } from "@/lib/volume";

export type LoadTrackOptions = {
  autoplay?: boolean;
  startTime?: number;
};

function waitForEvent(
  target: HTMLAudioElement,
  event: keyof HTMLMediaElementEventMap,
  timeoutMs: number
) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`Timed out waiting for ${event}`));
    }, timeoutMs);

    const onEvent = () => {
      cleanup();
      resolve();
    };

    const onError = () => {
      cleanup();
      reject(new Error("Audio failed to load"));
    };

    const cleanup = () => {
      clearTimeout(timer);
      target.removeEventListener(event, onEvent);
      target.removeEventListener("error", onError);
    };

    target.addEventListener(event, onEvent, { once: true });
    target.addEventListener("error", onError, { once: true });
  });
}

async function applyStartTime(audio: HTMLAudioElement, time: number) {
  if (time <= 0) return;

  if (audio.readyState < 1) {
    try {
      await waitForEvent(audio, "loadedmetadata", 12_000);
    } catch {
      return;
    }
  }

  const max = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : time;
  audio.currentTime = Math.min(Math.max(0, time), max);
}

async function waitForAudioRef(
  audioRef: RefObject<HTMLAudioElement | null>,
  timeoutMs = 3_000
) {
  const started = Date.now();

  while (!audioRef.current && Date.now() - started < timeoutMs) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  return audioRef.current;
}

const LOAD_TRACK_TIMEOUT_MS = 120_000;
const PLAY_START_TIMEOUT_MS = 8_000;

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function tryResumeAudioContext(ctx: AudioContext) {
  if (ctx.state !== "suspended") return;

  void ctx.resume().catch(() => {
    // Browsers require a user gesture; resume happens via primeAudioContext on click/key.
  });
}

type PlayerState = {
  track: Track | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  error: string | null;
  errorCause: unknown;
};

function createAnalyzer(ctx: AudioContext, tier: EqTier) {
  return new AudioMotionAnalyzer({
    audioCtx: ctx,
    connectSpeakers: false,
    useCanvas: false,
    mode: EQ_TIER_MODE[tier],
    ansiBands: true,
    frequencyScale: "log",
    minFreq: 20,
    maxFreq: 22000,
    fftSize: 8192,
    showPeaks: false,
    ledBars: false,
    lumiBars: false,
    start: true,
  });
}

export function useAudioPlayer(onEnded?: () => void) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const eqRef = useRef<EqEngine | null>(null);
  const analyzerRef = useRef<AudioMotionAnalyzer | null>(null);
  const graphReadyRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const volumeSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trackRef = useRef<Track | null>(null);
  const loadGenerationRef = useRef(0);
  const onEndedRef = useRef(onEnded);
  const [audioReady, setAudioReady] = useState(false);

  onEndedRef.current = onEnded;

  const [state, setState] = useState<PlayerState>({
    track: null,
    isPlaying: false,
    isLoading: false,
    currentTime: 0,
    duration: 0,
    error: null,
    errorCause: null,
  });

  const activeTierRef = useRef<EqTier | null>(null);
  const [tier, setTierState] = useState<EqTier>("beginner");
  const [bypass, setBypassState] = useState(() => loadBypass());
  const [gains, setGains] = useState<number[]>([]);
  const [bands, setBands] = useState<AnalyzerBarData[]>([]);
  const [analyzerVersion, setAnalyzerVersion] = useState(0);
  const [volume, setVolumeState] = useState(DEFAULT_VOLUME);
  const volumeRef = useRef(volume);
  volumeRef.current = volume;

  const applyVolume = useCallback((value: number) => {
    const clamped = clampVolume(value);
    const audio = audioRef.current;
    if (audio) {
      audio.volume = clamped;
    }
    setVolumeState(clamped);
    return clamped;
  }, []);

  const persistVolume = useCallback((videoId: string, nextVolume: number) => {
    if (volumeSaveTimerRef.current) {
      clearTimeout(volumeSaveTimerRef.current);
    }
    volumeSaveTimerRef.current = setTimeout(() => {
      void saveSongVolume(videoId, nextVolume);
    }, 500);
  }, []);

  const persistProfile = useCallback(
    (videoId: string, nextTier: EqTier, nextGains: number[]) => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }

      saveTimerRef.current = setTimeout(() => {
        void saveEqProfile(videoId, nextTier, nextGains);
      }, 500);
    },
    []
  );

  const applyGainsToEngine = useCallback(
    (nextGains: number[], videoId?: string, nextTier?: EqTier, persist = true) => {
      eqRef.current?.applyGains(nextGains);
      setGains(nextGains);

      if (persist && videoId && nextTier && !eqRef.current?.bypassed) {
        persistProfile(videoId, nextTier, nextGains);
      }
    },
    [persistProfile]
  );

  const applySongEq = useCallback(
    async (videoId: string, nextTier: EqTier) => {
      const nextBands = analyzerRef.current?.getBars() ?? [];
      const stored = await loadEqProfile(videoId, nextTier);
      const nextGains = stored ?? nextBands.map(() => 0);
      applyGainsToEngine(nextGains, videoId, nextTier, false);
    },
    [applyGainsToEngine]
  );

  const primeAudioContext = useCallback(() => {
    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      audioCtxRef.current = new AudioContext();
    }

    tryResumeAudioContext(audioCtxRef.current);
  }, []);

  const rebuildEqChain = useCallback(
    async (nextTier: EqTier, videoId?: string) => {
      const ctx = audioCtxRef.current;
      if (!ctx) return;

      analyzerRef.current?.destroy();
      analyzerRef.current = createAnalyzer(ctx, nextTier);

      if (!eqRef.current) {
        eqRef.current = new EqEngine(ctx);
        eqRef.current.connectToDestination(ctx.destination);
      }

      eqRef.current.buildFromBars(analyzerRef.current.getBars());
      eqRef.current.setBypass(bypass);

      if (sourceRef.current && eqRef.current) {
        analyzerRef.current.connectInput(eqRef.current.output);
      }

      const nextBands = analyzerRef.current.getBars();
      setBands(nextBands);
      setAnalyzerVersion((value) => value + 1);

      activeTierRef.current = nextTier;

      if (videoId) {
        await applySongEq(videoId, nextTier);
      } else {
        applyGainsToEngine(nextBands.map(() => 0), undefined, undefined, false);
      }
    },
    [applyGainsToEngine, applySongEq, bypass]
  );

  const ensureGraph = useCallback(
    async (audio: HTMLAudioElement, videoId?: string, songTier?: EqTier) => {
      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        audioCtxRef.current = new AudioContext();
      }

      const ctx = audioCtxRef.current;
      tryResumeAudioContext(ctx);

      if (!eqRef.current) {
        eqRef.current = new EqEngine(ctx);
        eqRef.current.connectToDestination(ctx.destination);
      }

      const activeTier = songTier ?? tier;
      const tierChanged =
        activeTierRef.current !== null && activeTierRef.current !== activeTier;

      if (!analyzerRef.current || tierChanged) {
        setTierState(activeTier);
        await rebuildEqChain(activeTier, videoId);
      } else if (videoId) {
        setTierState(activeTier);
        await applySongEq(videoId, activeTier);
      }

      if (!sourceRef.current) {
        sourceRef.current = ctx.createMediaElementSource(audio);
        sourceRef.current.connect(eqRef.current.input);

        if (analyzerRef.current) {
          analyzerRef.current.connectInput(eqRef.current.output);
        }

        graphReadyRef.current = true;
      }
    },
    [applySongEq, rebuildEqChain, tier]
  );

  const persistPlayback = useCallback((track: Track | null, currentTime: number, wasPlaying: boolean) => {
    patchPlayerSession({
      videoId: track?.videoId ?? null,
      currentTime,
      wasPlaying,
    });
  }, []);

  const persistPlaybackRef = useRef(persistPlayback);
  persistPlaybackRef.current = persistPlayback;

  const loadTrack = useCallback(
    async (track: Track, options: LoadTrackOptions = {}) => {
      const loadId = ++loadGenerationRef.current;
      const autoplay = options.autoplay ?? true;
      const startTime = options.startTime ?? 0;

      const commit = (patch: Partial<PlayerState>) => {
        setState((prev) => {
          if (loadId !== loadGenerationRef.current) return prev;
          return { ...prev, ...patch };
        });
      };

      trackRef.current = track;
      commit({
        track,
        isLoading: true,
        error: null,
        errorCause: null,
        currentTime: startTime,
        duration: track.duration ?? 0,
      });

      try {
        await withTimeout(
          (async () => {
            const prepared = await prepareTrack(track.videoId);
            if (loadId !== loadGenerationRef.current) return;

            const audio = (await waitForAudioRef(audioRef)) ?? audioRef.current;
            if (!audio) {
              throw new Error("Audio player not ready");
            }

            audio.src = streamUrl(track.videoId);
            audio.load();
            const songTier = await loadSongTier(track.videoId, prepared.song.preferredEqTier);
            applyVolume(resolveVolume(prepared.song.volume));
            await ensureGraph(audio, track.videoId, songTier);
            if (loadId !== loadGenerationRef.current) return;

            await applyStartTime(audio, startTime);

            const resolvedTime = audio.currentTime;
            persistPlayback(track, resolvedTime, false);

            if (autoplay) {
              try {
                await withTimeout(audio.play(), PLAY_START_TIMEOUT_MS, "Playback start");
                commit({
                  isPlaying: true,
                  isLoading: false,
                  currentTime: resolvedTime,
                });
                persistPlayback(track, resolvedTime, true);
              } catch {
                commit({
                  isPlaying: false,
                  isLoading: false,
                  currentTime: resolvedTime,
                });
              }
              return;
            }

            commit({
              isPlaying: false,
              isLoading: false,
              currentTime: resolvedTime,
            });
          })(),
          LOAD_TRACK_TIMEOUT_MS,
          "Track load"
        );
      } catch (error) {
        if (loadId !== loadGenerationRef.current) return;

        commit({
          isLoading: false,
          isPlaying: false,
          error: error instanceof Error ? error.message : "Playback failed",
          errorCause: error,
        });
      }
    },
    [applyVolume, ensureGraph, persistPlayback]
  );

  const setVolume = useCallback(
    (value: number) => {
      const next = applyVolume(value);
      if (state.track?.videoId) {
        persistVolume(state.track.videoId, next);
      }
    },
    [applyVolume, persistVolume, state.track?.videoId]
  );

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio?.src || audio.paused) return;

    audio.pause();
    setState((prev) => ({ ...prev, isPlaying: false }));
  }, []);

  const toggle = useCallback(async () => {
    primeAudioContext();

    const audio = audioRef.current;
    if (!audio?.src) return;

    if (audio.paused) {
      try {
        await audio.play();
        setState((prev) => ({ ...prev, isPlaying: true }));
      } catch {
        setState((prev) => ({ ...prev, isPlaying: false }));
      }
      return;
    }

    audio.pause();
    setState((prev) => ({ ...prev, isPlaying: false }));
  }, [primeAudioContext]);

  const seek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;

    const max = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : time;
    const next = Math.min(Math.max(0, time), max);

    audio.currentTime = next;
    setState((prev) => {
      if (prev.track) {
        persistPlayback(prev.track, next, !audio.paused);
      }
      return { ...prev, currentTime: next };
    });
  }, [persistPlayback]);

  const skipBy = useCallback((delta: number) => {
    const audio = audioRef.current;
    if (!audio) return;

    const max =
      Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : state.duration;
    const next = Math.min(Math.max(0, audio.currentTime + delta), max || Infinity);

    audio.currentTime = next;
    setState((prev) => ({ ...prev, currentTime: next }));
  }, [state.duration]);

  const setTier = useCallback(
    (nextTier: EqTier) => {
      if (state.track?.videoId) {
        saveSongTier(state.track.videoId, nextTier);
      }
      setTierState(nextTier);
      void rebuildEqChain(nextTier, state.track?.videoId);
    },
    [rebuildEqChain, state.track?.videoId]
  );

  const setBypass = useCallback((enabled: boolean) => {
    saveBypass(enabled);
    setBypassState(enabled);
    eqRef.current?.setBypass(enabled);
  }, []);

  const setBandGain = useCallback(
    (index: number, gain: number) => {
      if (bypass) return;

      const nextGains = [...gains];
      nextGains[index] = gain;
      applyGainsToEngine(nextGains, state.track?.videoId, tier);
    },
    [applyGainsToEngine, bypass, gains, state.track?.videoId, tier]
  );

  const resetEq = useCallback(() => {
    const preservedVolume = volumeRef.current;
    const flat = gains.map(() => 0);
    applyGainsToEngine(flat, state.track?.videoId, tier);
    applyVolume(preservedVolume);
  }, [applyGainsToEngine, applyVolume, gains, state.track?.videoId, tier]);

  useEffect(() => {
    let audio = audioRef.current;
    if (!audio) {
      audio = new Audio();
      audio.crossOrigin = "anonymous";
      audioRef.current = audio;
    }
    setAudioReady(true);

    let persistTimer: ReturnType<typeof setTimeout> | null = null;

    const schedulePersist = (wasPlaying: boolean) => {
      if (persistTimer) clearTimeout(persistTimer);
      persistTimer = setTimeout(() => {
        const track = trackRef.current;
        if (track) persistPlaybackRef.current(track, audio.currentTime, wasPlaying);
      }, 1500);
    };

    const onTimeUpdate = () => {
      setState((prev) => ({
        ...prev,
        currentTime: audio.currentTime,
        duration: audio.duration || prev.duration,
      }));
      if (!audio.paused) {
        schedulePersist(true);
      }
    };

    const handleEnded = () => {
      const track = trackRef.current;
      if (track) persistPlaybackRef.current(track, 0, false);
      setState((prev) => ({ ...prev, isPlaying: false }));
      onEndedRef.current?.();
    };

    const onPlay = () => {
      const track = trackRef.current;
      if (track) persistPlaybackRef.current(track, audio.currentTime, true);
      setState((prev) => ({ ...prev, isPlaying: true }));
    };

    const onPause = () => {
      const track = trackRef.current;
      if (track) persistPlaybackRef.current(track, audio.currentTime, false);
      setState((prev) => ({ ...prev, isPlaying: false }));
    };

    const flushPlayback = () => {
      const track = trackRef.current;
      if (track) persistPlaybackRef.current(track, audio.currentTime, !audio.paused);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushPlayback();
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    window.addEventListener("beforeunload", flushPlayback);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      if (volumeSaveTimerRef.current) {
        clearTimeout(volumeSaveTimerRef.current);
      }
      if (persistTimer) {
        clearTimeout(persistTimer);
      }

      flushPlayback();
      audio.pause();
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      window.removeEventListener("beforeunload", flushPlayback);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      setAudioReady(false);
    };
  }, []);

  return {
    ...state,
    audioReady,
    primeAudioContext,
    loadTrack,
    pause,
    toggle,
    seek,
    skipBy,
    volume,
    setVolume,
    eq: {
      tier,
      bypass,
      gains,
      bands,
      analyzer: analyzerRef.current,
      analyzerVersion,
      setTier,
      setBypass,
      setBandGain,
      resetEq,
    },
  };
}
