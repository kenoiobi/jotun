"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadPlayerSession, patchPlayerSession } from "@/lib/player-session-storage";
import type { Track } from "@/lib/api";

export type RestorePlayback = {
  currentTime: number;
  wasPlaying: boolean;
};

export function useQueue() {
  const [queue, setQueue] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [hydrated, setHydrated] = useState(false);
  const pendingRestoreRef = useRef<{ videoId: string; currentTime: number; wasPlaying: boolean } | null>(
    null
  );

  useEffect(() => {
    const session = loadPlayerSession();
    if (session) {
      setQueue(session.queue);
      setCurrentIndex(session.currentIndex);

      const current = session.queue[session.currentIndex];
      if (current && session.videoId === current.videoId) {
        pendingRestoreRef.current = {
          videoId: current.videoId,
          currentTime: session.currentTime,
          wasPlaying: session.wasPlaying,
        };
      }
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    patchPlayerSession({ queue, currentIndex });
  }, [hydrated, queue, currentIndex]);

  const current = currentIndex >= 0 ? queue[currentIndex] ?? null : null;

  const takeRestorePlayback = useCallback((videoId: string): RestorePlayback | null => {
    const pending = pendingRestoreRef.current;
    if (!pending || pending.videoId !== videoId) return null;

    pendingRestoreRef.current = null;
    return {
      currentTime: pending.currentTime,
      wasPlaying: pending.wasPlaying,
    };
  }, []);

  const playAllShuffled = useCallback((tracks: Track[]): Track | null => {
    if (tracks.length === 0) return null

    const shuffled = [...tracks]
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1))
      ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
    }

    pendingRestoreRef.current = null
    setQueue(shuffled)
    setCurrentIndex(0)
    return shuffled[0] ?? null
  }, []);

  const playNow = useCallback((track: Track) => {
    setQueue((prev) => {
      const existing = prev.findIndex((item) => item.videoId === track.videoId);
      if (existing === -1) {
        setCurrentIndex(prev.length);
        return [...prev, track];
      }
      setCurrentIndex(existing);
      return prev;
    });
  }, []);

  const addNext = useCallback((track: Track) => {
    setQueue((prev) => {
      if (prev.some((item) => item.videoId === track.videoId)) {
        return prev;
      }

      if (currentIndex === -1) {
        setCurrentIndex(0);
        return [track];
      }

      const next = [...prev];
      next.splice(currentIndex + 1, 0, track);
      return next;
    });
  }, [currentIndex]);

  const replaceTrack = useCallback((oldVideoId: string, newTrack: Track) => {
    setQueue((prev) => prev.map((item) => (item.videoId === oldVideoId ? newTrack : item)));
  }, []);

  const removeAt = useCallback((index: number) => {
    setQueue((prev) => {
      const next = prev.filter((_, i) => i !== index);
      setCurrentIndex((current) => {
        if (current === index) return Math.min(index, next.length - 1);
        if (current > index) return current - 1;
        return current;
      });
      return next;
    });
  }, []);

  const next = useCallback(() => {
    setCurrentIndex((index) => {
      if (index < 0) return index;
      return index < queue.length - 1 ? index + 1 : index;
    });
  }, [queue.length]);

  const previous = useCallback(() => {
    setCurrentIndex((index) => (index > 0 ? index - 1 : index));
  }, []);

  return {
    queue,
    current,
    currentIndex,
    hydrated,
    takeRestorePlayback,
    playAllShuffled,
    playNow,
    addNext,
    replaceTrack,
    removeAt,
    next,
    previous,
    setCurrentIndex,
  };
}
