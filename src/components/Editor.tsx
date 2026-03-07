import React, { useState, useMemo, useRef, useEffect } from "react";
import { JournalEntry, JournalType } from "../types";
import { JOURNAL_TYPES, SKETCH_TOOLS, PALETTE, SLEEP_QUALITY } from "../constants";
import { generateId, wc, formatDate, renderMarkdown } from "../utils";
import { Btn, WordGoalWidget, SaveDot, SketchCanvas as SketchCanvasComp } from "./Common";
import { generateAiImage } from "../services/geminiService";

// --- ScrapbookEditor ---
export function ScrapbookEditor({ c, journal, onUpdate }: { c: any; journal: JournalEntry; onUpdate: (id: string, upd: any) => void }) {
  const [images, setImages] = useState<any[]>(() => { try { return JSON.parse(journal.meta?.images || "[]"); } catch { return []; } });
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const save = (arr: any[]) => {
    setImages(arr);
    onUpdate(journal.id, {
      meta: { ...journal.meta, images: JSON.stringify(arr) },
      content: journal.content // Keep content as is
    });
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = ev.target?.result as string;
      save([...images, { id: generateId(), url: data, type: "upload", caption: "" }]);
    };
    reader.readAsDataURL(file);
  };

  const handleAiGen = async () => {
    if (!prompt.trim()) return;
    setGenerating(true);
    const url = await generateAiImage(prompt);
    if (url) {
      save([...images, { id: generateId(), url, type: "ai", prompt, caption: "" }]);
      setPrompt("");
    }
    setGenerating(false);
  };

  const removeImg = (id: string) => save(images.filter(img => img.id !== id));
  const updateCaption = (id: string, caption: string) => save(images.map(img => img.id === id ? { ...img, caption } : img));

  return (
    <div style={{ minHeight: "60vh", animation: "slideInRight .4s ease" }}>
      <div style={{ display: "grid", gridTemplateColumns: window.innerWidth < 680 ? "1fr" : "1fr 1fr", gap: 12, marginBottom: 24 }}>
        <div style={{ background: c.card, border: `1px dashed ${c.border}`, borderRadius: 12, padding: 20, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, cursor: "pointer", transition: "all .2s" }}
          onClick={() => fileRef.current?.click()}
          onMouseEnter={e => e.currentTarget.style.borderColor = c.accent}
          onMouseLeave={e => e.currentTarget.style.borderColor = c.border}>
          <span style={{ fontSize: 24 }}>📷</span>
          <span style={{ fontSize: 13, color: c.muted }}>Upload Photo</span>
          <input type="file" ref={fileRef} hidden accept="image/*" onChange={handleUpload} />
        </div>
        <div style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 12, padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 18 }}>✨</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: c.text }}>AI Scrapbook Art</span>
          </div>
          <textarea
            placeholder="Describe a whimsical scene…"
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            style={{ width: "100%", background: c.inputBg, border: `1px solid ${c.border}`, borderRadius: 8, padding: 8, fontSize: 12, color: c.text, resize: "none", height: 60, fontFamily: "inherit" }}
          />
          <Btn v={generating || !prompt.trim() ? "mb-dis" : "mb-primary"} onClick={handleAiGen} style={{ width: "100%", fontSize: 11 }}>
            {generating ? "Generating..." : "Create Magic"}
          </Btn>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 20 }}>
        {images.map((img, i) => (
          <div key={img.id} style={{
            background: c.card,
            border: `1px solid ${c.border}`,
            borderRadius: 16,
            padding: 12,
            position: "relative",
            animation: `fadeUp ${0.2 + i * 0.1}s ease`,
            boxShadow: "0 4px 12px rgba(0,0,0,0.03)",
            transform: `rotate(${(i % 2 === 0 ? 1 : -1) * (i % 3)}deg)`
          }}>
            <button onClick={() => removeImg(img.id)} style={{ position: "absolute", top: -8, right: -8, width: 24, height: 24, borderRadius: "50%", background: "#ff6b6b", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, zIndex: 10, boxShadow: "0 2px 6px rgba(0,0,0,0.1)" }}>✕</button>
            <div style={{ borderRadius: 10, overflow: "hidden", marginBottom: 10, background: c.inputBg, aspectRatio: "1/1" }}>
              <img src={img.url} alt="Scrapbook" style={{ width: "100%", height: "100%", objectFit: "cover" }} referrerPolicy="no-referrer" />
            </div>
            <input
              placeholder="Add a memory..."
              value={img.caption}
              onChange={e => updateCaption(img.id, e.target.value)}
              style={{ width: "100%", background: "transparent", border: "none", borderBottom: `1px solid ${c.border}`, fontSize: 13, color: c.text, fontFamily: "'Outfit', sans-serif", padding: "4px 0" }}
            />
            <div style={{ fontSize: 9, color: c.muted, marginTop: 6, textTransform: "uppercase", letterSpacing: ".05em" }}>
              {img.type === "ai" ? `✨ AI: ${img.prompt.slice(0, 20)}...` : "📷 Uploaded"}
            </div>
          </div>
        ))}
      </div>

      <textarea
        placeholder="Write more about these memories..."
        value={journal.content || ""}
        onChange={e => onUpdate(journal.id, { content: e.target.value })}
        style={{ width: "100%", marginTop: 40, background: "transparent", border: "none", resize: "none", fontSize: 16, lineHeight: 1.8, color: c.text, fontFamily: "'Outfit', sans-serif", minHeight: 200 }}
      />
    </div>
  );
}

// --- MetaFields ---
export function MetaFields({ c, type, meta, updateMeta }: { c: any; type: JournalType; meta: any; updateMeta: (k: string, v: any) => void }) {
  const inp = { background: "transparent", border: `1px solid ${c.border}`, borderRadius: 7, padding: "8px 11px", fontSize: 12.5, color: c.text, width: "100%", transition: "border-color .14s", fontFamily: "'DM Sans',sans-serif" };
  const lbl = { fontSize: 9.5, color: c.muted, letterSpacing: ".1em", textTransform: "uppercase", display: "block", marginBottom: 6 };
  const Pill = ({ label, active, onClick }: { label: string; active: boolean; onClick: () => void; key?: any }) => (
    <button onClick={onClick} style={{ padding: "4px 11px", borderRadius: 14, border: `1px solid ${active ? c.accent : c.border}`, background: active ? c.activeItem : c.inputBg, color: active ? c.accent : c.muted, fontSize: 11, cursor: "pointer", transition: "all .12s", fontFamily: "'DM Sans',sans-serif" }}>{label}</button>
  );

  if (type === "dream") return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div><label style={lbl as any}>Sleep Quality</label><div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>{SLEEP_QUALITY.map(q => <Pill key={q} label={q} active={meta.sleep === q} onClick={() => updateMeta("sleep", q)} />)}</div></div>
      <div>
        <label style={lbl as any}>Dream Emotion</label>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[{ e: "😌", l: "Peaceful" }, { e: "😰", l: "Fearful" }, { e: "🤩", l: "Euphoric" }, { e: "😢", l: "Sad" }, { e: "🌀", l: "Confused" }, { e: "💪", l: "Empowered" }, { e: "🔮", l: "Mystical" }].map(({ e, l }) => (
            <button key={l} onClick={() => updateMeta("emotion", l)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, cursor: "pointer", padding: "8px 10px", borderRadius: 8, background: meta.emotion === l ? c.activeItem : c.inputBg, border: `1px solid ${meta.emotion === l ? c.activeBorder : c.border}`, transition: "all .14s" }}>
              <span style={{ fontSize: 20 }}>{e}</span>
              <span style={{ fontSize: 9, color: meta.emotion === l ? c.accent : c.muted, letterSpacing: ".04em" }}>{l}</span>
            </button>
          ))}
        </div>
      </div>
      <div><label style={lbl as any}>Tags</label><div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>{["Lucid", "Recurring", "Nightmare", "Vivid", "Symbolic", "Prophetic"].map(t => { const a = (meta.tags || []).includes(t); return <Pill key={t} label={t} active={a} onClick={() => updateMeta("tags", a ? (meta.tags || []).filter((x: string) => x !== t) : [...(meta.tags || []), t])} />; })}</div></div>
    </div>
  );
  if (type === "travel") return (
    <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
      <div>
        <label style={lbl as any}>Location</label>
        <input style={inp as any} value={meta.location || ""} onChange={e => updateMeta("location", e.target.value)} placeholder="City, Country…" onFocus={(e: any) => e.target.style.borderColor = c.accent} onBlur={(e: any) => e.target.style.borderColor = c.border} />
        {meta.location && <a href={`https://maps.google.com?q=${encodeURIComponent(meta.location)}`} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 5, fontSize: 11, color: c.accent, opacity: .8 }}>📍 View on map ↗</a>}
      </div>
      <div><label style={lbl as any}>Mood</label><div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>{["Radiant", "Calm", "Anxious", "Numb", "Energised"].map(m => <Pill key={m} label={m} active={meta.mood === m} onClick={() => updateMeta("mood", m)} />)}</div></div>
    </div>
  );
  if (type === "food") return (
    <div style={{ display: "grid", gridTemplateColumns: window.innerWidth < 680 ? "1fr" : "1fr 1fr 1fr", gap: 13 }}>
      <div><label style={lbl as any}>Meal</label><input style={inp as any} value={meta.meal || ""} onChange={e => updateMeta("meal", e.target.value)} placeholder="What did you eat?" /></div>
      <div><label style={lbl as any}>Before</label><div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{["Great", "Okay", "Low"].map(m => <Pill key={m} label={m} active={meta.moodBefore === m} onClick={() => updateMeta("moodBefore", m)} />)}</div></div>
      <div><label style={lbl as any}>After</label><div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{["Great", "Okay", "Low"].map(m => <Pill key={m} label={m} active={meta.moodAfter === m} onClick={() => updateMeta("moodAfter", m)} />)}</div></div>
    </div>
  );
  if (type === "gratitude") return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {[1, 2, 3].map(n => (
        <div key={n}><label style={lbl as any}>Grateful for #{n}</label>
          <input style={inp as any} value={meta[`gratitude${n}`] || ""} onChange={e => updateMeta(`gratitude${n}`, e.target.value)}
            placeholder={n === 1 ? "A person who made a difference…" : n === 2 ? "Something simple you noticed…" : "An experience worth remembering…"}
            onFocus={(e: any) => e.target.style.borderColor = c.accent} onBlur={(e: any) => e.target.style.borderColor = c.border} /></div>
      ))}
    </div>
  );
  return null;
}

// --- BulletEditor ---
export function BulletEditor({ c, journal, onUpdate }: { c: any; journal: JournalEntry; onUpdate: (id: string, upd: any) => void }) {
  const [items, setItems] = useState<any[]>(() => { try { return JSON.parse(journal.meta?.bullets || "[]"); } catch { return []; } });
  const [justChecked, setJustChecked] = useState<string | null>(null);
  const save = (arr: any[]) => { setItems(arr); onUpdate(journal.id, { meta: { ...journal.meta, bullets: JSON.stringify(arr) }, content: arr.map(i => (i.done ? "✓ " : "• ") + i.text + (i.recurring ? " ↻" : "")).join("\n") }); };
  const toggle = (id: string) => { const it = items.find(i => i.id === id); if (!it.done) { setJustChecked(id); setTimeout(() => setJustChecked(null), 350); } save(items.map(i => i.id === id ? { ...i, done: !i.done } : i)); };
  const done = items.filter(i => i.done).length, pct = items.length ? done / items.length : 0;
  return (
    <div style={{ minHeight: "55vh", animation: "slideInRight .4s ease" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
        <span style={{ fontSize: 9.5, color: c.muted, letterSpacing: ".08em", textTransform: "uppercase" }}>{done} / {items.length} complete</span>
        <div style={{ flex: 1, height: 2, background: c.border, borderRadius: 1 }}>
          <div style={{ height: "100%", width: `${pct * 100}%`, background: c.accent, borderRadius: 1, transition: "width .45s ease" }} />
        </div>
        <span style={{ fontSize: 10.5, color: c.accent }}>{Math.round(pct * 100)}%</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
        {items.map(item => (
          <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 9, padding: "9px 4px", borderBottom: `1px solid ${c.border}`, animation: "slideL .18s ease" }}>
            <button onClick={() => toggle(item.id)}
              style={{ width: 20, height: 20, borderRadius: 5, flexShrink: 0, border: `1px solid ${item.done ? c.accent : c.border}`, background: item.done ? c.activeItem : c.inputBg, color: item.done ? c.accent : c.muted, fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all .15s", animation: justChecked === item.id ? "pop .3s ease" : "none" }}>
              {item.done ? "✓" : ""}
            </button>
            <input value={item.text} onChange={e => save(items.map(i => i.id === item.id ? { ...i, text: e.target.value } : i))}
              onKeyDown={e => e.key === "Enter" && save([...items, { id: generateId(), text: "", done: false, recurring: false }])}
              style={{ flex: 1, background: "none", border: "none", fontSize: 15, color: item.done ? c.muted : c.text, textDecoration: item.done ? "line-through" : "none", fontFamily: "'Lora',serif", lineHeight: 1.7, transition: "color .15s" }} placeholder="New task…" />
            <button onClick={() => save(items.map(i => i.id === item.id ? { ...i, recurring: !i.recurring } : i))} title="Recurring"
              style={{ fontSize: 11, color: item.recurring ? c.accent : c.muted, background: "none", border: `1px solid ${item.recurring ? c.activeBorder : "transparent"}`, borderRadius: 5, padding: "2px 5px", cursor: "pointer", transition: "all .12s" }}>↻</button>
            <button onClick={() => save(items.filter(i => i.id !== item.id))}
              style={{ fontSize: 11, color: c.muted, background: "none", border: "none", cursor: "pointer", opacity: .4, padding: "2px 4px", transition: "opacity .12s" }}
              onMouseEnter={e => (e.currentTarget as any).style.opacity = ".9"} onMouseLeave={e => (e.currentTarget as any).style.opacity = ".4"}>✕</button>
          </div>
        ))}
      </div>
      <button onClick={() => save([...items, { id: generateId(), text: "", done: false, recurring: false }])}
        style={{ marginTop: 12, width: "100%", padding: "9px 14px", borderRadius: 8, background: "transparent", border: `1px dashed ${c.border}`, color: c.muted, fontSize: 13, cursor: "pointer", fontFamily: "'DM Sans',sans-serif", transition: "all .14s" }}
        onMouseEnter={e => { (e.currentTarget as any).style.borderColor = c.accent; (e.currentTarget as any).style.color = c.accent; (e.currentTarget as any).style.borderStyle = "solid"; }}
        onMouseLeave={e => { (e.currentTarget as any).style.borderColor = c.border; (e.currentTarget as any).style.color = c.muted; (e.currentTarget as any).style.borderStyle = "dashed"; }}>
        + Add item
      </button>
      <textarea placeholder="Notes & reflections…" value={journal.content?.includes("•") ? "" : journal.content || ""} onChange={e => onUpdate(journal.id, { content: e.target.value })}
        style={{ width: "100%", marginTop: 22, background: "transparent", border: "none", resize: "none", fontSize: 15, lineHeight: 1.95, color: c.text, fontFamily: "'Lora',serif", minHeight: 150 }} />
    </div>
  );
}

// --- ArtCanvas ---
export function ArtCanvas({ c, canvasRef, brushColor, setBrushColor, brushSize, setBrushSize, journal, onUpdate }: { c: any; canvasRef: React.RefObject<HTMLCanvasElement | null>; brushColor: string; setBrushColor: (c: string) => void; brushSize: number; setBrushSize: (s: number) => void; journal: JournalEntry; onUpdate: (id: string, upd: any) => void }) {
  const [drawing, setDrawing] = useState(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const pos = (e: any) => { const r = canvasRef.current?.getBoundingClientRect(); if (!r) return { x: 0, y: 0 }; if (e.touches) return { x: e.touches[0].clientX - r.left, y: e.touches[0].clientY - r.top }; return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const start = (e: any) => { setDrawing(true); last.current = pos(e); };
  const move = (e: any) => { if (!drawing || !canvasRef.current) return; const ctx = canvasRef.current.getContext("2d"); if (!ctx) return; const p = pos(e); ctx.beginPath(); ctx.moveTo(last.current?.x ?? p.x, last.current?.y ?? p.y); ctx.lineTo(p.x, p.y); ctx.strokeStyle = brushColor; ctx.lineWidth = brushSize; ctx.lineCap = "round"; ctx.stroke(); last.current = p; };
  const stop = () => setDrawing(false);
  const clear = () => { if (!canvasRef.current) return; canvasRef.current.getContext("2d")?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height); };
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "9px 12px", background: c.card, border: `1px solid ${c.border}`, borderRadius: 8, marginBottom: 8 }}>
        <input type="color" value={brushColor} onChange={e => setBrushColor(e.target.value)} style={{ width: 26, height: 26, border: "none", borderRadius: 4, cursor: "pointer" }} />
        <input type="range" min="1" max="30" value={brushSize} onChange={e => setBrushSize(Number(e.target.value))} style={{ width: 90, accentColor: c.accent }} />
        <div style={{ display: "flex", gap: 4, marginLeft: "auto" }}>
          {PALETTE.slice(0, 8).map(col => (
            <button key={col} onClick={() => setBrushColor(col)} style={{ width: 14, height: 14, borderRadius: "50%", background: col, border: brushColor === col ? `2px solid ${c.accent}` : `1px solid ${c.border}`, cursor: "pointer", transition: "transform .1s" }}
              onMouseEnter={e => (e.currentTarget as any).style.transform = "scale(1.3)"} onMouseLeave={e => (e.currentTarget as any).style.transform = "scale(1)"} />
          ))}
        </div>
        <button onClick={clear} style={{ padding: "4px 9px", borderRadius: 6, border: `1px solid ${c.border}`, background: c.inputBg, color: c.muted, fontSize: 10, cursor: "pointer" }}>Clear</button>
      </div>
      <canvas ref={canvasRef} width={800} height={500}
        onMouseDown={start} onMouseMove={move} onMouseUp={stop} onMouseLeave={stop}
        onTouchStart={start} onTouchMove={move} onTouchEnd={stop}
        style={{ width: "100%", border: `1px solid ${c.border}`, borderRadius: 8, background: c.canvasBg, cursor: "crosshair", display: "block", touchAction: "none" }} />
      <textarea placeholder="Describe your artwork…" value={journal.content || ""} onChange={e => onUpdate(journal.id, { content: e.target.value })}
        style={{ width: "100%", marginTop: 10, background: "transparent", border: "none", resize: "none", fontSize: 14, lineHeight: 1.9, color: c.text, fontFamily: "'Lora',serif", minHeight: 70 }} />
    </div>
  );
}

// --- SentenceFocusEditor ---
export function SentenceFocusEditor({ c, journal, onUpdate, typewriter, focusMode, taRef }: { c: any; journal: JournalEntry; onUpdate: (id: string, upd: any) => void; typewriter: boolean; focusMode: boolean; taRef: React.RefObject<HTMLTextAreaElement | null> }) {
  const [activeSent, setActiveSent] = useState(0);

  const sentences = useMemo(() => {
    const raw = journal.content || "";
    return raw.split(/(?<=[.!?])\s+/).filter(Boolean);
  }, [journal.content]);

  const handleChange = (e: any) => onUpdate(journal.id, { content: e.target.value });

  const handleClick = (e: any) => {
    const ta = taRef.current;
    if (!ta) return;
    const pos = ta.selectionStart;
    let idx = 0, cumLen = 0;
    for (let i = 0; i < sentences.length; i++) {
      cumLen += sentences[i].length + (i < sentences.length - 1 ? 1 : 0);
      if (pos <= cumLen) { idx = i; break; }
    }
    setActiveSent(idx);
  };

  const isSerifType = journal.type === "stream" || journal.type === "gratitude" || journal.type === "dream";

  if (!sentences.length) {
    return (
      <textarea ref={taRef} autoFocus placeholder={getPlaceholder(journal.type)}
        value={journal.content || ""} onChange={handleChange}
        style={{ width: "100%", minHeight: "calc(100vh - 280px)", background: "transparent", border: "none", resize: "none", fontSize: focusMode ? 20 : 17, lineHeight: 1.95, color: c.text, fontFamily: isSerifType ? "'Lora',serif" : "'DM Sans',sans-serif", caretColor: c.accent, maxWidth: "65ch" }} />
    );
  }

  return (
    <div style={{ maxWidth: "65ch", position: "relative" }}>
      <div style={{ marginBottom: 16, padding: "8px 12px", background: c.card, border: `1px solid ${c.border}`, borderRadius: 8, fontSize: 10.5, color: c.muted, letterSpacing: ".05em" }}>
        ◎ Sentence focus — click any sentence to highlight it. Edit in the field below.
      </div>
      <div style={{ lineHeight: 2, fontSize: isSerifType ? 17 : 15, fontFamily: isSerifType ? "'Lora',serif" : "'DM Sans',sans-serif", marginBottom: 24, maxWidth: "65ch" }}>
        {sentences.map((s, i) => (
          <span key={i} onClick={() => setActiveSent(i)}
            style={{ color: i === activeSent ? c.text : c.muted, opacity: i === activeSent ? 1 : 0.28, cursor: "pointer", transition: "all .25s", borderBottom: i === activeSent ? `1px solid ${c.accent}` : "1px solid transparent", paddingBottom: 1 }}>
            {s}{i < sentences.length - 1 ? " " : ""}
          </span>
        ))}
      </div>
      <textarea ref={taRef} autoFocus
        value={journal.content || ""} onChange={handleChange} onClick={handleClick}
        placeholder="Keep writing…"
        style={{ width: "100%", minHeight: 180, background: c.inputBg, border: `1px solid ${c.border}`, borderRadius: 9, resize: "none", fontSize: isSerifType ? 17 : 15, lineHeight: 1.95, color: c.text, fontFamily: isSerifType ? "'Lora',serif" : "'DM Sans',sans-serif", caretColor: c.accent, padding: "12px 14px" }}
        onFocus={(e: any) => e.target.style.borderColor = c.accent} onBlur={(e: any) => e.target.style.borderColor = c.border} />
    </div>
  );
}

const getPlaceholder = (type: string) => ({
  stream: "Let the words flow. Don't think, just write…",
  gratitude: "What moved you today? What are you thankful for?",
  dream: "Close your eyes. What did you dream last night?",
  travel: "Where are you? What did you see, feel, taste?",
  food: "Describe your meal, the flavors, the experience…",
  art: "Write about your artwork, your vision, your process…",
  bullet: "Start adding tasks and notes…",
  scrapbook: "Add photos and AI art to your scrapbook…",
})[type] || "Start writing…";

// --- EditorView ---
export function EditorView({ c, journal, onUpdate, onDelete, focusMode, typewriter, artRef, sketchRef, brushColor, setBrushColor, brushSize, setBrushSize, sketchTool, setSketchTool, sketchBg, setSketchBg, dm, wordGoal, setWordGoal, sentFocus, flowActive, setFlow, formatFlow, flowSecs, onShare }: any) {
  const [showMeta, setShowMeta] = useState(false);
  const [mdMode, setMdMode] = useState(false);
  const [tagOpen, setTagOpen] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);
  const meta = journal.meta || {};
  const tags = journal.tags || [];
  const tInfo = JOURNAL_TYPES.find(t => t.id === journal.type);
  const prompt = useMemo(() => {
    const pool = (PROMPTS as any)[journal.type] || (PROMPTS as any).stream;
    return pool[Math.floor(Date.now() / 86400000) % pool.length];
  }, [journal.type]);
  const wcNow = wc(journal.content);

  const updateMeta = (k: string, v: any) => onUpdate(journal.id, { meta: { ...meta, [k]: v } });
  const addTag = (t: string) => { const tag = t.trim().toLowerCase().replace(/\s+/g, "-"); if (tag && !tags.includes(tag)) onUpdate(journal.id, { tags: [...tags, tag] }); setTagInput(""); };
  const remTag = (t: string) => onUpdate(journal.id, { tags: tags.filter((x: string) => x !== t) });

  useEffect(() => {
    if (!typewriter || !taRef.current) return;
    const el = taRef.current;
    const fn = () => {
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 28;
      const line = el.value.substr(0, el.selectionEnd).split("\n").length;
      el.scrollTop = (line - 1) * lh - el.clientHeight / 2 + lh;
    };
    el.addEventListener("keyup", fn); el.addEventListener("click", fn);
    return () => { el.removeEventListener("keyup", fn); el.removeEventListener("click", fn); };
  }, [typewriter]);

  const isCanvas = journal.type === "sketch" || journal.type === "art";
  const isBullet = journal.type === "bullet";
  const isScrapbook = journal.type === "scrapbook";
  const isWriting = !isCanvas && !isBullet && !isScrapbook;
  const showPrompt = isWriting && !journal.content?.trim() && !focusMode;

  return (
    <div style={{ maxWidth: focusMode ? 660 : 760, margin: "0 auto", padding: focusMode ? "66px 32px" : window.innerWidth < 680 ? "16px 16px 80px" : "26px 32px 80px", animation: "slideInRight .3s ease", position: "relative", zIndex: 1 }}>
      {!focusMode && (
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 20 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, color: tInfo?.color || c.accent, background: `${tInfo?.color || c.accent}16`, border: `1px solid ${tInfo?.color || c.accent}26`, borderRadius: 16, padding: "4px 12px", letterSpacing: ".04em" }}>{tInfo?.icon} {tInfo?.label}</span>
          <span style={{ fontSize: 11, color: c.muted, fontWeight: 600 }}>{formatDate(journal.created)}</span>
          <span style={{ fontSize: 11, color: c.muted, opacity: .6 }}>·</span>
          <span style={{ fontSize: 11, color: c.muted, fontWeight: 600 }}>{wcNow} words</span>
          <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
            {isWriting && (
              <Btn v={`mb-ghost${mdMode ? " mb-sel" : ""}`} onClick={() => setMdMode(m => !m)} style={{ fontSize: 11, padding: "4px 10px" }}>{mdMode ? "✎ Edit" : "◎ Preview"}</Btn>
            )}
            <Btn v={`mb-ghost${showMeta ? " mb-sel" : ""}`} onClick={() => setShowMeta(m => !m)} style={{ fontSize: 11, padding: "4px 10px" }}>▼ Fields</Btn>
            <Btn v={`mb-ghost${tagOpen ? " mb-sel" : ""}`} onClick={() => setTagOpen(o => !o)} style={{ fontSize: 11, padding: "4px 10px" }}>
              # Tags{tags.length > 0 ? <span style={{ color: c.accent, marginLeft: 3 }}>({tags.length})</span> : null}
            </Btn>
            <Btn v="mb-ghost" onClick={() => onDelete(journal.id)} style={{ fontSize: 11, padding: "4px 10px", color: "#ff6b6b" }}>🗑 Delete</Btn>
          </div>
        </div>
      )}

      {tagOpen && !focusMode && (
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 5, marginBottom: 14, padding: "9px 12px", background: c.card, border: `1px solid ${c.border}`, borderRadius: 8, animation: "fadeUp .14s ease" }}>
          {tags.map((t: string) => (
            <span key={t} style={{ display: "inline-flex", alignItems: "center", gap: 4, background: `${c.accent}14`, border: `1px solid ${c.accent}26`, borderRadius: 14, padding: "3px 10px", fontSize: 10.5, color: c.accent }}>
              #{t}
              <button onClick={() => remTag(t)} style={{ background: "none", border: "none", color: c.accent, fontSize: 12, cursor: "pointer", lineHeight: 1, padding: 0, opacity: .5 }}>×</button>
            </span>
          ))}
          <input value={tagInput} onChange={e => setTagInput(e.target.value)} placeholder="add tag, Enter"
            onKeyDown={e => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(tagInput); } if (e.key === "Backspace" && !tagInput && tags.length) remTag(tags[tags.length - 1]); if (e.key === "Escape") setTagOpen(false); }}
            style={{ background: "transparent", border: "none", fontSize: 11, color: c.muted, minWidth: 100 }} />
        </div>
      )}

      {showMeta && !focusMode && !isCanvas && (
        <div style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 9, padding: "16px 16px", marginBottom: 16, animation: "fadeUp .14s ease" }}>
          <MetaFields c={c} type={journal.type} meta={meta} updateMeta={updateMeta} />
        </div>
      )}

      {showPrompt && (
        <div style={{ borderRadius: 8, padding: "10px 14px", background: `${c.accent}0c`, border: `1px solid ${c.accent}1e`, marginBottom: 16, fontFamily: "'Lora',serif", fontStyle: "italic", fontSize: 13, color: c.muted, lineHeight: 1.6 }}>
          <span style={{ fontSize: 9, letterSpacing: ".1em", textTransform: "uppercase", fontFamily: "'DM Sans',sans-serif", marginRight: 8, opacity: .55, fontStyle: "normal" }}>Prompt</span>
          {prompt}
        </div>
      )}

      {journal.type === "sketch"
        ? <SketchCanvasComp c={c} canvasRef={sketchRef} brushColor={brushColor} setBrushColor={setBrushColor} brushSize={brushSize} setBrushSize={setBrushSize} tool={sketchTool} setTool={setSketchTool} bg={sketchBg} setBg={setSketchBg} dm={dm} />
        : journal.type === "art"
          ? <ArtCanvas c={c} canvasRef={artRef} brushColor={brushColor} setBrushColor={setBrushColor} brushSize={brushSize} setBrushSize={setBrushSize} journal={journal} onUpdate={onUpdate} />
          : journal.type === "bullet"
            ? <BulletEditor c={c} journal={journal} onUpdate={onUpdate} />
            : journal.type === "scrapbook"
              ? <ScrapbookEditor c={c} journal={journal} onUpdate={onUpdate} />
              : mdMode
                ? <div className="mdr" style={{ color: c.text }} dangerouslySetInnerHTML={{ __html: renderMarkdown(journal.content) }} />
              : sentFocus
                ? <SentenceFocusEditor c={c} journal={journal} onUpdate={onUpdate} taRef={taRef} typewriter={typewriter} focusMode={focusMode} />
                : (
                  <div className={!focusMode && !typewriter ? "ep" : ""} style={{}}>
                    <textarea ref={taRef} autoFocus
                      placeholder={getPlaceholder(journal.type)}
                      value={journal.content || ""}
                      onChange={e => onUpdate(journal.id, { content: e.target.value })}
                      style={{
                        width: "100%",
                        minHeight: typewriter ? "calc(100vh - 200px)" : "calc(100vh - 280px)",
                        background: "transparent",
                        border: "none",
                        resize: "none",
                        fontSize: focusMode ? 20 : journal.type === "stream" || journal.type === "gratitude" || journal.type === "dream" ? 17 : 15,
                        lineHeight: typewriter ? 2.4 : 1.95,
                        color: c.text,
                        fontFamily: journal.type === "stream" || journal.type === "gratitude" || journal.type === "dream"
                          ? "'Lora',Georgia,serif"
                          : "'DM Sans',system-ui,sans-serif",
                        fontWeight: 400,
                        paddingTop: typewriter ? "38vh" : 0,
                        transition: "padding .3s ease",
                        caretColor: c.accent,
                        maxWidth: "65ch",
                        letterSpacing: ".005em",
                      }} />
                  </div>
                )
      }
    </div>
  );
}

const PROMPTS: Record<string, string[]> = {
  stream: ["What's weighing on you right now?", "Start with the weather inside your head.", "What would you tell your past self today?", "What do you want to remember about this moment?", "Where do your thoughts keep returning to?"],
  gratitude: ["What almost went unnoticed today?", "Name one small thing that made you feel held.", "Who quietly made your day easier?", "What did your body do today that you're grateful for?", "What ordinary moment felt secretly beautiful?"],
  dream: ["What feelings lingered when you woke?", "Was there a symbol or image that stayed with you?", "Who appeared in your dream, and why might they?", "What did the light look like in your dream?", "What emotion did you feel most intensely?"],
  travel: ["What surprised you about this place?", "Describe one sound you'll remember.", "What did you eat, and how did it taste?", "What did you notice that tourists miss?", "What does this place smell like?"],
  food: ["How did the first bite feel?", "What memories does this meal bring up?", "Who would you share this dish with?", "What would you change next time?", "Describe the texture in one sentence."],
  bullet: ["What's the one thing that would make today a win?", "What are you avoiding that needs doing?", "What did yesterday teach you?", "What can you let go of today?", "What are you most looking forward to?"],
  art: ["What emotion drove this piece?", "What are you trying to say that words can't?", "What surprised you in the process?", "What would you do differently?", "What does this work mean to you right now?"],
  sketch: ["What are you feeling in your hands today?", "What shape keeps appearing in your mind?", "Draw what you can't say out loud.", "What texture do you want to explore?", "Let your hand move without thinking."],
  scrapbook: ["What moment do you want to freeze in time?", "If today was a picture, what would it look like?", "Capture a feeling through an image.", "What's the most beautiful thing you saw today?", "Create a scene that feels like a dream."],
};
