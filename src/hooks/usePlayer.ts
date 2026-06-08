"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { prepareTrack, streamUrl, type Track } from "@/lib/api";

type PlayerState = {
  track: Track | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  error: string | null;
  errorCause: unknown;
};

export function usePlayer(onEnded?: () => void) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<PlayerState>({
    track: null,
    isPlaying: false,
    isLoading: false,
    currentTime: 0,
    duration: 0,
    error: null,
    errorCause: null,
  });

  const loadTrack = useCallback(async (track: Track, autoplay = true) => {
    setState((prev) => ({
      ...prev,
      track,
      isLoading: true,
      error: null,
      errorCause: null,
      currentTime: 0,
      duration: track.duration ?? 0,
    }));

    try {
      await prepareTrack(track.videoId);
      const audio = audioRef.current;
      if (!audio) return;

      audio.src = streamUrl(track.videoId);
      audio.load();

      if (autoplay) {
        await audio.play();
        setState((prev) => ({ ...prev, isPlaying: true, isLoading: false }));
      } else {
        setState((prev) => ({ ...prev, isPlaying: false, isLoading: false }));
      }
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        isPlaying: false,
        error: error instanceof Error ? error.message : "Playback failed",
        errorCause: error,
      }));
    }
  }, []);

  const toggle = useCallback(async () => {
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
  }, []);

  const seek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;

    const max = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : time;
    const next = Math.min(Math.max(0, time), max);

    audio.currentTime = next;
    setState((prev) => ({ ...prev, currentTime: next }));
  }, []);

  const skipBy = useCallback((delta: number) => {
    const audio = audioRef.current;
    if (!audio) return;

    const max = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : state.duration;
    const next = Math.min(Math.max(0, audio.currentTime + delta), max || Infinity);

    audio.currentTime = next;
    setState((prev) => ({ ...prev, currentTime: next }));
  }, [state.duration]);

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    const onTimeUpdate = () => {
      setState((prev) => ({
        ...prev,
        currentTime: audio.currentTime,
        duration: audio.duration || prev.duration,
      }));
    };

    const handleEnded = () => {
      setState((prev) => ({ ...prev, isPlaying: false }));
      onEnded?.();
    };

    const onPlay = () => setState((prev) => ({ ...prev, isPlaying: true }));
    const onPause = () => setState((prev) => ({ ...prev, isPlaying: false }));

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);

    return () => {
      audio.pause();
      audio.src = "";
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
    };
  }, [onEnded]);

  return {
    ...state,
    loadTrack,
    toggle,
    seek,
    skipBy,
  };
}
