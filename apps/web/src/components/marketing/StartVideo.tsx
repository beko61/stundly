"use client";

import { useRef, useState } from "react";
import Link from "next/link";

const SRC = "/video/stundly-in-einer-minute";

/** Vorstellungsvideo der Startseite. Lädt erst beim Abspielen (7 MB); ältere iPhones können WebM nicht. */
export function StartVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <p role="status">
        Das Video lässt sich gerade nicht abspielen. <Link href="/demo" className="mkt-link">Demo ohne Anmeldung ansehen</Link>
      </p>
    );
  }
  // Fehler beim Laden meldet onError; ein abgelehntes play() lässt die Steuerleiste stehen
  const start = () => { setStarted(true); ref.current?.focus(); ref.current?.play().catch(() => {}); };
  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 300, justifySelf: "center" }}>
      <video
        ref={ref}
        controls={started}
        tabIndex={started ? 0 : -1}
        playsInline
        preload="none"
        width={720}
        height={1280}
        src={`${SRC}.webm`}
        poster={`${SRC}.webp`}
        aria-label="Video: Stundly in einer Minute"
        onError={() => setFailed(true)}
        style={{ display: "block", width: "100%", height: "auto", borderRadius: 10 }}
      >
        <track kind="captions" srcLang="de" label="Deutsch" src={`${SRC}.vtt`} />
      </video>
      {!started && (
        <button
          type="button"
          onClick={start}
          aria-label="Video abspielen"
          style={{ position: "absolute", inset: 0, width: "100%", border: 0, borderRadius: 10, background: "transparent", cursor: "pointer", display: "grid", placeItems: "center" }}
        >
          <svg width="76" height="76" viewBox="0 0 76 76" aria-hidden="true">
            <circle cx="38" cy="38" r="36" fill="#1f2a37" fillOpacity="0.85" stroke="#fff" strokeWidth="2" />
            <path d="M31 24l22 14-22 14z" fill="#fff" />
          </svg>
        </button>
      )}
    </div>
  );
}
