"use client";

import { useEffect, useRef, useState } from "react";
import { music, ui, type Lang } from "@/lib/content";

/** Storage throws when the visitor blocks cookies. The music works without it. */
const recall = (box: () => Storage, key: string) => {
  try {
    return box().getItem(key);
  } catch {
    return null;
  }
};
const keep = (box: () => Storage, key: string, value: string) => {
  try {
    box().setItem(key, value);
  } catch {}
};
const visit = () => sessionStorage;
const always = () => localStorage;

const GESTURES = ["pointerdown", "pointerup", "touchend", "keydown", "click"];

/**
 * The song starts with the page. Browsers refuse sound until the visitor has
 * touched the page, so when that happens it starts on the first click, tap or
 * key instead. The button always stops it, and that choice is remembered.
 */
export function Music({ lang, src }: { lang: Lang; src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const wanted = useRef(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const song = audio.current!;
    const page = new AbortController();
    const waiting = new AbortController();
    wanted.current = recall(always, "music") !== "off";
    song.volume = 0.7;
    // The other language is another page: carry on from the same second there.
    song.currentTime = Number(recall(visit, "music-at")) || 0;

    const follow = () => {
      if (document.hidden) song.pause();
      else if (wanted.current) song.play().catch(() => {});
    };
    const touched = (e: Event) => {
      if (!button.current?.contains(e.target as Node)) follow();
    };
    for (const g of GESTURES) addEventListener(g, touched, { signal: waiting.signal, passive: true });
    song.addEventListener("playing", () => waiting.abort(), { signal: page.signal });
    document.addEventListener("visibilitychange", follow, { signal: page.signal });
    addEventListener("pagehide", () => keep(visit, "music-at", String(song.currentTime)), { signal: page.signal });
    follow();

    return () => {
      waiting.abort();
      page.abort();
      song.pause();
    };
  }, []);

  const toggle = () => {
    const song = audio.current!;
    wanted.current = song.paused;
    keep(always, "music", song.paused ? "on" : "off");
    if (song.paused) song.play().catch(() => {});
    else song.pause();
  };

  return (
    <div className="music">
      <audio ref={audio} src={src} loop preload="none" onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button
        type="button" ref={button} className={`music-button${playing ? " playing" : ""}`} onClick={toggle}
        aria-label={`${playing ? ui.musicStop[lang] : ui.musicPlay[lang]}: ${music.title}, ${music.artist}`}
      >
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
          <path className="note" d="M7 15.2V4.6l9-1.9v10.6M7 15.2a2.4 2.1 0 1 1-4.8 0 2.4 2.1 0 0 1 4.8 0Zm9-1.9a2.4 2.1 0 1 1-4.8 0 2.4 2.1 0 0 1 4.8 0Z" />
          <g className="bars"><path d="M3 17V7" /><path d="M7.7 17V3" /><path d="M12.3 17V7" /><path d="M17 17V5" /></g>
        </svg>
        <span>{ui.music[lang]}</span>
      </button>
    </div>
  );
}
