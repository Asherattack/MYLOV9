import React, { useState, useEffect, useRef } from "react";
import { AMBIENT_SOUNDS } from "../constants";

interface BtnProps {
  key?: any;
  onClick?: (e: React.MouseEvent) => void;
  children: React.ReactNode;
  v?: string;
  style?: React.CSSProperties;
  title?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}

export function Btn({ onClick, children, v = "", style = {}, title, disabled, type = "button" }: BtnProps) {
  return (
    <button
      type={type}
      className={["mb", v, disabled ? "mb-dis" : ""].filter(Boolean).join(" ")}
      onClick={disabled ? undefined : onClick}
      title={title}
      style={style}
    >
      {children}
    </button>
  );
}

export function Ring({ value, max, size = 34, stroke = 2.5, color }: { value: number; max: number; size?: number; stroke?: number; color: string }) {
  const r = (size - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(1, value / Math.max(1, max));
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)", flexShrink: 0 }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(199,206,234,0.2)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={circ}
        strokeDashoffset={circ * (1 - pct)}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset .5s ease" }}
      />
    </svg>
  );
}

export function SaveDot({ status, c }: { status: "saving" | "saved" | "error"; c: any }) {
  const color = status === "saving" ? c.accent : status === "saved" ? "#4ade80" : "#f87171";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div style={{ width: 6, height: 6, borderRadius: "50%", background: color, boxShadow: `0 0 8px ${color}66`, transition: "all .3s" }} />
      <span style={{ fontSize: 10, color: c.muted, textTransform: "uppercase", letterSpacing: ".05em" }}>{status}</span>
    </div>
  );
}

export function WordGoalWidget({ current, goal, onSetGoal, c }: { current: number; goal: number; onSetGoal: (n: number) => void; c: any }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(goal));
  const inputRef = useRef<HTMLInputElement>(null);

  const open = () => { setDraft(String(goal)); setEditing(true); };
  const commit = () => { const n = parseInt(draft, 10); if (n >= 10 && n <= 99999) onSetGoal(n); setEditing(false); };
  const done = current >= goal;

  useEffect(() => { if (editing) inputRef.current?.select(); }, [editing]);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, background: c.card, border: `1px solid ${c.border}`, padding: "8px 16px", borderRadius: 24, cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,.03)" }} onClick={!editing ? open : undefined}>
      <Ring value={current} max={goal} size={24} stroke={2.5} color={done ? c.accent : c.muted} />
      {editing ? (
        <input ref={inputRef} type="number" value={draft} onChange={e => setDraft(e.target.value)} onBlur={commit} onKeyDown={e => e.key === "Enter" && commit()}
          style={{ width: 50, background: "transparent", border: "none", fontSize: 12, color: c.text, textAlign: "center", outline: "none", fontFamily: "'Outfit', sans-serif" }} />
      ) : (
        <span style={{ fontSize: 12, color: c.text, fontWeight: 600 }}>{current} / {goal} <span style={{ color: c.muted, fontWeight: 400, marginLeft: 2 }}>words</span></span>
      )}
    </div>
  );
}

export function AmbientPlayer({ c }: { c: any }) {
  const isMobile = window.innerWidth < 680;
  const [soundId, setSoundId] = useState<string | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<any[]>([]);

  const toggle = (id: string) => {
    if (soundId === id) setSoundId(null);
    else setSoundId(id);
  };

  useEffect(() => {
    if (!soundId) {
      if (ctxRef.current && ctxRef.current.state !== "closed") {
        ctxRef.current.close();
        ctxRef.current = null;
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    ctxRef.current = ctx;

    const nodes: any[] = [];
    const makeNoise = () => {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      return buf;
    };

    if (soundId === "rain") {
      const src = ctx.createBufferSource(); src.buffer = makeNoise(); src.loop = true;
      const filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = 1200; filter.Q.value = 0.3;
      const gain = ctx.createGain(); gain.gain.value = 0.08;
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      src.start(); nodes.push(src);
    } else if (soundId === "fire") {
      const src = ctx.createBufferSource(); src.buffer = makeNoise(); src.loop = true;
      const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 300;
      const gain = ctx.createGain(); gain.gain.value = 0.12;
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      src.start(); nodes.push(src);
    } else if (soundId === "cafe") {
      [400, 800].forEach(f => {
        const src = ctx.createBufferSource(); src.buffer = makeNoise(); src.loop = true;
        const filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = f; filter.Q.value = 4;
        const gain = ctx.createGain(); gain.gain.value = 0.01;
        src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
        src.start(); nodes.push(src);
      });
    } else if (soundId === "crickets") {
      const src = ctx.createBufferSource(); src.buffer = makeNoise(); src.loop = true;
      const filter = ctx.createBiquadFilter(); filter.type = "highpass"; filter.frequency.value = 3000;
      const gain = ctx.createGain(); gain.gain.value = 0.005;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 4;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.005;
      lfo.connect(lfoGain); lfoGain.connect(gain.gain);
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      src.start(); lfo.start(); nodes.push(src, lfo);
    } else if (soundId === "waves") {
      const src = ctx.createBufferSource(); src.buffer = makeNoise(); src.loop = true;
      const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 400;
      const gain = ctx.createGain(); gain.gain.value = 0.05;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.1;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.04;
      lfo.connect(lfoGain); lfoGain.connect(gain.gain);
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      src.start(); lfo.start(); nodes.push(src, lfo);
    }

    nodesRef.current = nodes;
    return () => {
      nodes.forEach(n => { try { n.stop(); } catch(e){} });
      if (ctx.state !== "closed") {
        ctx.close();
      }
    };
  }, [soundId]);

  return (
    <div style={{ display: "flex", gap: isMobile ? 8 : 6, flexWrap: "wrap" }}>
      {AMBIENT_SOUNDS.map(s => (
        <button key={s.id} onClick={() => toggle(s.id)}
          style={{ width: isMobile ? 36 : 32, height: isMobile ? 36 : 32, borderRadius: 8, background: soundId === s.id ? c.activeItem : c.inputBg, border: `1px solid ${soundId === s.id ? c.accent : c.border}`, color: soundId === s.id ? c.accent : c.muted, cursor: "pointer", fontSize: isMobile ? 16 : 14, display: "flex", alignItems: "center", justifyContent: "center", transition: "all .15s" }} title={s.label}>
          {s.emoji}
        </button>
      ))}
    </div>
  );
}

export function OnThisDayWidget({ c, entry, onOpen }: { c: any; entry: any; onOpen: (id: string) => void }) {
  if (!entry) return null;
  return (
    <div 
      onClick={() => onOpen(entry.id)}
      style={{ 
        background: c.card, 
        border: `1px solid ${c.border}`, 
        borderRadius: 20, 
        padding: "16px 20px", 
        cursor: "pointer",
        boxShadow: "0 4px 12px rgba(0,0,0,0.02)",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        animation: "fadeUp .4s ease"
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 14 }}>🕰️</span>
        <span style={{ fontSize: 10, color: c.muted, letterSpacing: ".1em", textTransform: "uppercase", fontWeight: 700 }}>On This Day</span>
      </div>
      <div style={{ fontSize: 14, fontWeight: 700, color: c.text }}>{entry.title}</div>
      <div style={{ fontSize: 12, color: c.muted, fontStyle: "italic", opacity: 0.8 }}>{entry.content?.slice(0, 60)}...</div>
    </div>
  );
}

export function SketchCanvas({ c, canvasRef, brushColor, setBrushColor, brushSize, setBrushSize, tool, setTool, bg, setBg, dm }: { c: any; canvasRef: React.RefObject<HTMLCanvasElement | null>; brushColor: string; setBrushColor: (c: string) => void; brushSize: number; setBrushSize: (s: number) => void; tool: "pen" | "brush" | "eraser"; setTool: (t: "pen" | "brush" | "eraser") => void; bg: string; setBg: (b: string) => void; dm: boolean }) {
  const isMobile = window.innerWidth < 680;
  const [drawing, setDrawing] = useState(false);
  const last = useRef<{ x: number; y: number } | null>(null);

  const pos = (e: any) => {
    const r = canvasRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    if (e.touches) return { x: e.touches[0].clientX - r.left, y: e.touches[0].clientY - r.top };
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const start = (e: any) => { setDrawing(true); last.current = pos(e); };
  const move = (e: any) => {
    if (!drawing || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(last.current?.x ?? p.x, last.current?.y ?? p.y);
    ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = tool === "eraser" ? (bg === "transparent" ? (dm ? "#2D2A32" : "#F8F0FF") : bg) : brushColor;
    ctx.lineWidth = tool === "brush" ? brushSize * 2 : brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    last.current = p;
  };
  const stop = () => setDrawing(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: isMobile ? "8px 12px" : "10px 16px", background: c.card, border: `1px solid ${c.border}`, borderRadius: 16, boxShadow: "0 4px 12px rgba(0,0,0,0.02)", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 6 }}>
          {(["pen", "brush", "eraser"] as const).map(t => (
            <button key={t} onClick={() => setTool(t)} style={{ padding: isMobile ? "8px 12px" : "6px 10px", borderRadius: 10, border: `1px solid ${tool === t ? c.accent : "transparent"}`, background: tool === t ? c.activeItem : "transparent", color: tool === t ? c.accent : c.muted, cursor: "pointer", fontSize: isMobile ? 16 : 14, transition: "all .2s" }}>
              {t === "pen" ? "✏️" : t === "brush" ? "🖌️" : "🧽"}
            </button>
          ))}
        </div>
        <div style={{ width: 1, height: 24, background: c.border }} />
        <input type="color" value={brushColor} onChange={e => setBrushColor(e.target.value)} style={{ width: 32, height: 32, border: "none", borderRadius: 6, cursor: "pointer" }} />
        <input type="range" min="1" max="20" value={brushSize} onChange={e => setBrushSize(Number(e.target.value))} style={{ width: isMobile ? "100%" : 100, accentColor: c.accent, order: isMobile ? 4 : 0 }} />
        <div style={{ marginLeft: isMobile ? 0 : "auto", display: "flex", gap: 6 }}>
          {["transparent", "#ffffff", "#F8F0FF", "#2D2A32"].map(b => (
            <button key={b} onClick={() => setBg(b)} style={{ width: 26, height: 26, borderRadius: 6, background: b === "transparent" ? "none" : b, border: `1px solid ${bg === b ? c.accent : c.border}`, cursor: "pointer", position: "relative", transition: "all .2s" }}>
              {b === "transparent" && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(45deg, transparent 45%, #ff6b6b 45%, #ff6b6b 55%, transparent 55%)" }} />}
            </button>
          ))}
        </div>
      </div>
      <canvas ref={canvasRef} width={800} height={500} onMouseDown={start} onMouseMove={move} onMouseUp={stop} onMouseLeave={stop} onTouchStart={start} onTouchMove={move} onTouchEnd={stop}
        style={{ width: "100%", height: "auto", background: bg === "transparent" ? c.canvasBg : bg, border: `1px solid ${c.border}`, borderRadius: 20, cursor: "crosshair", touchAction: "none", boxShadow: "0 8px 24px rgba(0,0,0,0.04)" }} />
    </div>
  );
}
