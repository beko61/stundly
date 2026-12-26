"use client";

import { useRef, useState } from "react";
import type React from "react";
import { createPortal } from "react-dom";
import { useModalA11y } from "@/hooks/useModalA11y";

const MAX_ZOOM = 5;
const TAP_ZOOM = 2.5;

interface Pt { x: number; y: number }
interface View extends Pt { zoom: number }
const START: View = { zoom: 1, x: 0, y: 0 };

/**
 * Foto im Vollbild: zwei Finger = zoomen, ein Finger = verschieben, Tippen aufs Foto = Zoom an/aus.
 * ✕, Esc oder Tippen neben das Foto schließt nur das Foto — das Fenster darunter bleibt offen.
 */
export function PhotoViewer({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const dialogRef = useModalA11y<HTMLDivElement>({ onClose });
  const imgRef = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, Pt>());
  const moved = useRef(false); // Wischen/Zoomen darf nicht als Tippen zählen
  const downAt = useRef<Pt>({ x: 0, y: 0 });
  const [view, setView] = useState<View>(START);

  /** Punkt `from` des Fotos nach `to` bringen (Koordinaten ab Bildschirmmitte), Foto bleibt am Rand hängen. */
  function move(v: View, from: Pt, to: Pt, nextZoom: number): View {
    const zoom = Math.min(MAX_ZOOM, Math.max(1, nextZoom));
    const img = imgRef.current;
    const maxX = Math.max(0, ((img?.offsetWidth ?? 0) * zoom - window.innerWidth) / 2);
    const maxY = Math.max(0, ((img?.offsetHeight ?? 0) * zoom - window.innerHeight) / 2);
    const x = to.x - (from.x - v.x) * (zoom / v.zoom);
    const y = to.y - (from.y - v.y) * (zoom / v.zoom);
    return { zoom, x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) };
  }

  const point = (e: React.MouseEvent): Pt => ({ x: e.clientX - window.innerWidth / 2, y: e.clientY - window.innerHeight / 2 });
  const mid = (p: Pt[]): Pt => ({ x: (p[0]!.x + p[p.length - 1]!.x) / 2, y: (p[0]!.y + p[p.length - 1]!.y) / 2 });
  const dist = (p: Pt[]) => (p.length < 2 ? 1 : Math.max(1, Math.hypot(p[0]!.x - p[1]!.x, p[0]!.y - p[1]!.y)));

  function onDown(e: React.PointerEvent) {
    if (pointers.current.size === 0) { moved.current = false; downAt.current = point(e); }
    else moved.current = true;
    if (pointers.current.size < 2) pointers.current.set(e.pointerId, point(e));
  }

  function onMove(e: React.PointerEvent) {
    if (!pointers.current.has(e.pointerId)) return;
    const now = point(e);
    if (Math.hypot(now.x - downAt.current.x, now.y - downAt.current.y) > 8) moved.current = true;
    if (!moved.current) return;
    const before = [...pointers.current.values()];
    pointers.current.set(e.pointerId, now);
    const after = [...pointers.current.values()];
    setView(v => move(v, mid(before), mid(after), v.zoom * (dist(after) / dist(before))));
  }

  const onUp = (e: React.PointerEvent) => { pointers.current.delete(e.pointerId); };

  function onTap(e: React.MouseEvent) {
    if (moved.current) return;
    if (e.target !== imgRef.current) { onClose(); return; }
    const p = point(e);
    setView(v => (v.zoom > 1 ? START : move(v, p, p, TAP_ZOOM)));
  }

  return createPortal(
    // Portal: Klicks steigen in React trotzdem zum Fenster darunter auf → hier stoppen
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={alt} onClick={e => e.stopPropagation()}
      style={{ position: "fixed", inset: 0, zIndex: 1100, background: "rgba(0,0,0,0.92)" }}>
      <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={onUp} onClick={onTap}
        style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", touchAction: "none" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={imgRef} src={src} alt={alt} draggable={false} style={{
          maxWidth: "100%", maxHeight: "100%", objectFit: "contain", userSelect: "none", cursor: view.zoom > 1 ? "zoom-out" : "zoom-in",
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
        }} />
      </div>
      <button type="button" onClick={onClose} aria-label="Foto schließen" style={{
        position: "absolute", top: "calc(12px + env(safe-area-inset-top))", right: 12, width: 44, height: 44,
        borderRadius: 22, border: "none", background: "rgba(27,33,39,0.8)", color: "#fff", fontSize: 20, cursor: "pointer",
      }}>✕</button>
    </div>,
    document.body,
  );
}
