import React, { useState, useMemo, useEffect } from "react";
import { JournalEntry, JournalType, Mood, Reflection } from "../types";
import { JOURNAL_TYPES, MOODS, THEMES } from "../constants";
import { Btn, WordGoalWidget, OnThisDayWidget, Ring } from "./Common";
import { wc, ymd, timeAgo, buildWordCloud, getOnThisDay, buildHeatmap, accentRgba } from "../utils";
import { generateYearReview, generateAssistantChatResponse } from "../services/geminiService";
import { useRef } from "react";

// --- EmptyState ---
export function EmptyState({ c, onNew }: { c: any; onNew: () => void }) {
  const qs = [
    { t: "The act of writing is the act of discovering what you believe.", a: "David Hare" },
    { t: "Fill your paper with the breathings of your heart.", a: "Wordsworth" },
    { t: "Journal writing is a voyage to the interior.", a: "Christina Baldwin" },
    { t: "A diary means yes indeed.", a: "Anaïs Nin" },
  ];
  const q = qs[Math.floor(Date.now() / 86400000) % 4];
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", flexDirection: "column", padding: 48, animation: "fadeUp .4s ease" }}>
      <div className="ff-serif" style={{ fontSize: 72, fontWeight: 700, color: c.accent, opacity: 0.15, lineHeight: 1, marginBottom: 26, letterSpacing: ".2em" }}>
        RVIVE
      </div>
      <div style={{ maxWidth: 400, textAlign: "center", marginBottom: 36 }}>
        <div className="ff-lora" style={{ fontSize: 18, color: c.text, opacity: 0.7, lineHeight: 1.8, fontStyle: "italic", marginBottom: 12 }}>
          "{q.t}"
        </div>
        <div style={{ fontSize: 12, color: c.muted, letterSpacing: ".08em", fontWeight: 600 }}>— {q.a}</div>
      </div>
      <Btn v="mb-primary" onClick={onNew} style={{ padding: "14px 32px", fontSize: 14, letterSpacing: ".05em", borderRadius: 20 }}>
        Begin Your Journey
      </Btn>
      <div style={{ fontSize: 12, color: c.muted, marginTop: 14, letterSpacing: ".04em" }}>Every thought is a star in your sky.</div>
    </div>
  );
}

// --- NewJournalView ---
export function NewJournalView({
  c,
  newType,
  setNewType,
  newTitle,
  setNewTitle,
  onCreate,
  onCancel,
}: {
  c: any;
  newType: JournalType | null;
  setNewType: (t: JournalType) => void;
  newTitle: string;
  setNewTitle: (t: string) => void;
  onCreate: () => void;
  onCancel: () => void;
}) {
  const ready = newTitle.trim() && newType;
  return (
    <div style={{ maxWidth: 600, margin: "48px auto", padding: "0 24px", animation: "slideInLeft .4s ease" }}>
      <div className="ff-serif" style={{ fontSize: 42, fontWeight: 700, color: c.text, marginBottom: 8 }}>
        New Journal
      </div>
      <div className="ff-lora" style={{ fontSize: 15, color: c.muted, marginBottom: 32, fontStyle: "italic", opacity: 0.8 }}>
        Choose a format that resonates with your heart today.
      </div>
      <div style={{ marginBottom: 24 }}>
        <label style={{ fontSize: 11, color: c.muted, letterSpacing: ".1em", textTransform: "uppercase", display: "block", marginBottom: 10, fontWeight: 700 }}>Title</label>
        <input
          autoFocus
          placeholder="Give this journal a name…"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && ready && onCreate()}
          style={{
            width: "100%",
            background: c.inputBg,
            border: `2px solid ${c.border}`,
            borderRadius: 16,
            padding: "14px 18px",
            fontSize: 16,
            color: c.text,
            fontFamily: "'Outfit', sans-serif",
            transition: "all .2s",
            boxShadow: "0 4px 12px rgba(0,0,0,0.02)",
          }}
          onFocus={(e) => (e.target.style.borderColor = c.accent)}
          onBlur={(e) => (e.target.style.borderColor = c.border)}
        />
      </div>
      <div style={{ marginBottom: 32 }}>
        <label style={{ fontSize: 11, color: c.muted, letterSpacing: ".1em", textTransform: "uppercase", display: "block", marginBottom: 12, fontWeight: 700 }}>Format</label>
        <div style={{ display: "grid", gridTemplateColumns: window.innerWidth < 680 ? "1fr" : "1fr 1fr", gap: 10 }}>
          {JOURNAL_TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => setNewType(t.id)}
              style={{
                textAlign: "left",
                padding: "16px",
                borderRadius: 16,
                background: newType === t.id ? c.activeItem : c.inputBg,
                border: `2px solid ${newType === t.id ? c.activeBorder : c.border}`,
                cursor: "pointer",
                transition: "all .2s",
                animation: "fadeUp .2s ease",
                boxShadow: newType === t.id ? `0 4px 12px ${c.accent}22` : "0 2px 6px rgba(0,0,0,0.01)",
              }}
            >
              <div style={{ fontSize: 22, marginBottom: 8, color: t.color }}>{t.icon}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: c.text, marginBottom: 4 }}>{t.label}</div>
              <div style={{ fontSize: 12, color: c.muted, lineHeight: 1.4 }}>{t.desc}</div>
            </button>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", gap: 12 }}>
        <Btn v={ready ? "mb-primary" : "mb-dis"} disabled={!ready} onClick={onCreate} style={{ padding: "12px 28px", fontSize: 14, borderRadius: 16 }}>
          Create Journal
        </Btn>
        <Btn v="mb-ghost" onClick={onCancel} style={{ padding: "12px 20px", fontSize: 14, borderRadius: 16 }}>
          Cancel
        </Btn>
      </div>
    </div>
  );
}

// --- DashboardView ---
export function DashboardView({
  c,
  journals,
  moods,
  onMood,
  onNew,
  onOpen,
  onDelete,
  onFilterDate,
  reflection,
  onGenerateReflection,
  isGeneratingReflection,
  streak,
  longestStr,
  wordGoal,
  setWordGoal,
  isMobile,
}: {
  c: any;
  journals: JournalEntry[];
  moods: any[];
  onMood: (mId: string) => void;
  onNew: (type: JournalType) => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onFilterDate?: (date: string | null) => void;
  reflection?: Reflection | null;
  onGenerateReflection?: () => void;
  isGeneratingReflection?: boolean;
  streak: number;
  longestStr: number;
  wordGoal: number;
  setWordGoal: (n: number) => void;
  isMobile?: boolean;
}) {
  const active = journals.filter((j) => !j.archived);
  const totalWords = active.reduce((a, j) => a + wc(j.content), 0);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning, dreamer" : hour < 17 ? "Good afternoon, dreamer" : "Good evening, dreamer";
  const today = ymd();
  const todayMood = moods.find(m => m.date === today)?.moodId;
  const cloud = useMemo(() => buildWordCloud(journals), [journals]);
  const onThisDay = useMemo(() => getOnThisDay(journals), [journals]);
  const weekDays = useMemo(() =>
    Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - 6 + i);
      return ymd(d);
    }), []);
  const weekWords = weekDays.map((d) => journals.filter((j) => ymd(j.updated) === d).reduce((a, j) => a + wc(j.content), 0));
  const byType = JOURNAL_TYPES.map((t) => ({ ...t, count: active.filter((j) => j.type === t.id).length })).filter((t) => t.count > 0);

  return (
    <div style={{ maxWidth: 840, margin: "0 auto", padding: isMobile ? "0 20px 60px" : "0 0 60px", overflowY: "auto", height: "100%", animation: "fadeIn .6s ease" }}>
      <div style={{ marginBottom: 32, display: "flex", flexDirection: isMobile ? "column" : "row", justifyContent: "space-between", alignItems: isMobile ? "flex-start" : "flex-end", gap: isMobile ? 24 : 0 }}>
        <div>
          <div className="ff-serif" style={{ fontSize: isMobile ? 32 : 42, fontWeight: 700, color: c.text, letterSpacing: "-.02em" }}>
            {greeting}
          </div>
          <div style={{ fontSize: 13, color: c.muted, marginTop: 6, letterSpacing: ".04em", fontWeight: 500 }}>
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, overflowX: isMobile ? "auto" : "visible", width: isMobile ? "100%" : "auto", paddingBottom: isMobile ? 8 : 0, WebkitOverflowScrolling: "touch" }}>
          {JOURNAL_TYPES.slice(0, 5).map(t => (
            <Btn key={t.id} v="mb-ghost" onClick={() => onNew(t.id)} style={{ fontSize: 12, gap: 8, borderRadius: 14, padding: "8px 14px", whiteSpace: "nowrap" }}>
              <span>{t.icon}</span> {t.label}
            </Btn>
          ))}
        </div>
      </div>

      {onThisDay.length > 0 && (
        <div className="scroll-reveal" style={{ background: c.card, border: `1px solid ${c.border}`, borderLeft: `4px solid ${c.accent}`, borderRadius: 16, padding: "18px 20px", marginBottom: 20, boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
          <div style={{ fontSize: 11, color: c.accent, letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 12, fontWeight: 700 }}>On This Day</div>
          {onThisDay.slice(0, 3).map((j) => {
            const yr = new Date(j.created).getFullYear(),
              t = JOURNAL_TYPES.find((x) => x.id === j.type);
            return (
              <div
                key={j.id}
                className="ecard"
                onClick={() => onOpen(j.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 14px",
                  borderRadius: 12,
                  marginBottom: 4,
                  cursor: "pointer"
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 700, color: c.muted, width: 45, flexShrink: 0 }}>{yr}</div>
                <div style={{ width: 1, height: 28, background: c.border, flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                    <span style={{ color: t?.color || c.accent, fontSize: 14 }}>{t?.icon}</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: c.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{j.title}</span>
                  </div>
                  <div className="ff-lora" style={{ fontSize: 12, color: c.muted, fontStyle: "italic", opacity: 0.8 }}>
                    {j.content?.slice(0, 65).trim()}
                    {j.content?.length > 65 ? "…" : ""}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Soul Mirror Reflection */}
      <div className="scroll-reveal" style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 24, padding: isMobile ? "24px" : "32px", marginBottom: 32, boxShadow: "0 8px 32px rgba(0,0,0,0.03)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -20, right: -20, fontSize: 120, opacity: 0.03, pointerEvents: "none" }}>✨</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 20 }}>🪞</span>
              <span style={{ fontSize: 11, color: c.accent, letterSpacing: ".15em", textTransform: "uppercase", fontWeight: 800 }}>Soul Mirror Reflection</span>
            </div>
            <div style={{ fontSize: 13, color: c.muted, fontStyle: "italic" }}>A poetic look back at your recent thoughts...</div>
          </div>
          <Btn v={isGeneratingReflection ? "mb-dis" : "mb-ghost"} onClick={onGenerateReflection} style={{ fontSize: 11, padding: "6px 14px", borderRadius: 12 }}>
            {isGeneratingReflection ? "Polishing the mirror..." : reflection ? "Refresh Reflection" : "Generate Reflection"}
          </Btn>
        </div>

        {reflection ? (
          <div style={{ animation: "fadeUp .5s ease" }}>
            <div className="ff-serif" style={{ fontSize: 17, lineHeight: 1.8, color: c.text, marginBottom: 20, fontStyle: "italic" }}>
              {reflection.content}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
              {reflection.themes.map(t => (
                <span key={t} style={{ fontSize: 10, background: `${c.accent}14`, color: c.accent, padding: "4px 12px", borderRadius: 12, fontWeight: 700, letterSpacing: ".02em" }}>#{t}</span>
              ))}
            </div>
            <div style={{ borderTop: `1px solid ${c.border}`, paddingTop: 16, fontSize: 13, color: c.muted, display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 16 }}>✨</span>
              {reflection.encouragement}
            </div>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "20px 0", color: c.muted, fontSize: 14 }}>
            {journals.length < 3 ? "Write a few more entries to unlock your Soul Mirror..." : "Click the button above to see what your soul has been saying."}
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2,1fr)" : "repeat(4,1fr)", gap: 12, marginBottom: 20 }}>
        {[
          { l: "Journals", v: active.length, i: "📖" },
          { l: "Words", v: totalWords.toLocaleString(), i: "✍️" },
          { l: "Streak", v: streak, hi: streak > 0 ? "🔥" : null, i: "✨" },
          { l: "Best Streak", v: longestStr, i: "🏆" },
        ].map((s, i) => (
          <div key={s.l} className="scroll-reveal" style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 16, padding: "16px 18px", animation: `fadeUp ${0.1 + i * 0.08}s ease`, boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
            <div style={{ fontSize: 18, marginBottom: 8 }}>{s.i}</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
              <div className="ff-serif" style={{ fontSize: isMobile ? 24 : 32, fontWeight: 700, color: c.accent, lineHeight: 1 }}>
                {s.v}
              </div>
              {s.hi && <span style={{ fontSize: 18 }}>{s.hi}</span>}
            </div>
            <div style={{ fontSize: 11, color: c.muted, textTransform: "uppercase", letterSpacing: ".08em", marginTop: 6, fontWeight: 700 }}>{s.l}</div>
          </div>
        ))}
      </div>

      <div className="scroll-reveal" style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 16, padding: "18px 20px", marginBottom: 20, boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
        <div style={{ fontSize: 11, color: c.muted, letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 16, fontWeight: 700 }}>Words This Week</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 64 }}>
          {weekDays.map((d, i) => {
            const max = Math.max(...weekWords, 1),
              pct = weekWords[i] / max,
              isToday = d === today;
            const label = new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "short" }).slice(0, 1);
            return (
              <div key={d} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "flex-end" }}>
                  <div
                    style={{
                      width: "100%",
                      borderRadius: "6px 6px 2px 2px",
                      height: `${Math.max(4, pct * 100)}%`,
                      background: isToday ? c.accent : c.accentAlt || "#C7CEEA",
                      transition: "height .6s ease",
                      opacity: isToday ? 1 : 0.7,
                    }}
                  />
                </div>
                <div style={{ fontSize: 10, color: isToday ? c.accent : c.muted, fontWeight: 700 }}>{label}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr auto", gap: 16, marginBottom: 20 }}>
        <div style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 16, padding: isMobile ? "16px" : "18px 20px", boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
          <div style={{ fontSize: 11, color: c.muted, letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 16, fontWeight: 700 }}>Today's Mood</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
            {MOODS.map((m) => {
              const active = todayMood === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => onMood(m.id)}
                  style={{
                    padding: isMobile ? "6px 12px" : "8px 16px",
                    borderRadius: 20,
                    border: `1px solid ${active ? m.color : c.border}`,
                    background: active ? `${m.color}20` : c.inputBg,
                    color: active ? m.color : c.text,
                    fontSize: isMobile ? 11 : 12,
                    cursor: "pointer",
                    transition: "all .2s",
                    fontFamily: "'Outfit', sans-serif",
                    fontWeight: 600,
                  }}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center", overflowX: "auto", paddingBottom: 4 }}>
            <span style={{ fontSize: 10, color: c.muted, letterSpacing: ".05em", textTransform: "uppercase", width: 32, fontWeight: 700, flexShrink: 0 }}>Week</span>
            {weekDays.map((d) => {
              const mood = MOODS.find((m) => m.id === moods.find((x: any) => x.date === d)?.moodId);
              return (
                <div
                  key={d}
                  title={mood ? `${d}: ${mood.label}` : d}
                  style={{ width: 20, height: 20, borderRadius: "50%", background: mood ? `${mood.color}28` : c.inputBg, border: `1px solid ${mood ? mood.color : c.border}`, flexShrink: 0, transition: "all .2s" }}
                />
              );
            })}
          </div>
        </div>
        <div style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 16, padding: isMobile ? "16px" : "18px 20px", minWidth: isMobile ? "auto" : 140, boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
          <div style={{ fontSize: 11, color: c.muted, letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 12, fontWeight: 700 }}>Word Goal</div>
          <div className="ff-serif" style={{ fontSize: isMobile ? 28 : 32, fontWeight: 700, color: c.accent, marginBottom: 10 }}>
            {wordGoal}
          </div>
          <input
            type="number"
            value={wordGoal}
            onChange={(e) => setWordGoal(Number(e.target.value) || 500)}
            min={50}
            max={9999}
            style={{ width: "100%", background: c.inputBg, border: `2px solid ${c.border}`, borderRadius: 12, padding: "8px 12px", fontSize: 13, color: c.text, fontWeight: 600, fontFamily: "inherit" }}
          />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 150px", gap: 16, marginBottom: 20 }}>
        {cloud.length > 0 ? (
          <div style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 16, padding: "18px 20px", boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
            <div style={{ fontSize: 11, color: c.muted, letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 16, fontWeight: 700 }}>Gratitude Cloud</div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", lineHeight: 1.6, justifyContent: "center" }}>
              {cloud.slice(0, 28).map(({ word, count }) => {
                const max = cloud[0]?.count || 1,
                  size = 12 + Math.round((count / max) * 16),
                  op = 0.4 + Math.round((count / max) * 0.6 * 10) / 10;
                return (
                  <span key={word} className="ff-serif" style={{ fontSize: size, color: c.accentAlt || "#C7CEEA", opacity: op, cursor: "default", fontWeight: 700 }}>
                    {word}
                  </span>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 16, padding: "24px", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
            <div style={{ textAlign: "center", color: c.muted, fontSize: 13, fontStyle: "italic", fontFamily: "'Outfit', sans-serif", lineHeight: 1.6, opacity: 0.7 }}>
              Write gratitude journals
              <br />
              to see your word cloud
            </div>
          </div>
        )}
        <div style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 16, padding: "18px 20px", boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
          <div style={{ fontSize: 11, color: c.muted, letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 12, fontWeight: 700 }}>By Type</div>
          <div style={{ display: "flex", flexDirection: isMobile ? "row" : "column", flexWrap: isMobile ? "wrap" : "nowrap", gap: 8 }}>
            {byType.map((t) => (
              <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 8, background: isMobile ? c.inputBg : "transparent", padding: isMobile ? "4px 10px" : 0, borderRadius: isMobile ? 10 : 0 }}>
                <span style={{ color: t.color, fontSize: 14, width: 18 }}>{t.icon}</span>
                <span style={{ flex: 1, fontSize: 12, color: c.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 600 }}>{t.label}</span>
                <span style={{ fontSize: 11, color: c.muted, background: c.inputBg, borderRadius: 10, padding: "2px 8px", fontWeight: 700 }}>{t.count}</span>
              </div>
            ))}
            {!byType.length && <div style={{ fontSize: 12, color: c.muted, fontStyle: "italic", fontFamily: "'Outfit', sans-serif", opacity: 0.6 }}>No journals yet</div>}
          </div>
        </div>
      </div>

      <div>
        <div style={{ fontSize: 11, color: c.muted, letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 12, fontWeight: 700 }}>Recent Entries</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {active
            .sort((a, b) => new Date(b.updated).getTime() - new Date(a.updated).getTime())
            .slice(0, 5)
            .map((j, i) => {
              const t = JOURNAL_TYPES.find((x) => x.id === j.type);
              const animClass = i % 2 === 0 ? "slide-in-left" : "slide-in-right";
              return (
                <div
                  key={j.id}
                  className={`ecard ${animClass}`}
                  onClick={() => onOpen(j.id)}
                  style={{
                    background: c.card,
                    border: `1px solid ${c.border}`,
                    borderRadius: 16,
                    padding: "14px 18px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.02)",
                    cursor: "pointer",
                    animationDelay: `${i * 0.05}s`
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                      <span style={{ color: t?.color || c.accent, fontSize: 16, flexShrink: 0 }}>{t?.icon}</span>
                      <span style={{ fontSize: 15, fontWeight: 700, color: c.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{j.title}</span>
                    </div>
                    <div className="ff-lora" style={{ fontSize: 12, color: c.muted, fontStyle: "italic", opacity: 0.8 }}>
                      {j.content?.slice(0, 65).trim() || "Empty"}
                      {j.content?.length > 65 ? "…" : ""}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
                    <div style={{ fontSize: 11, color: c.muted, textAlign: "right", fontWeight: 600 }}>
                      <div>{timeAgo(j.updated)}</div>
                      <div style={{ color: c.accent, opacity: 0.8, marginTop: 4 }}>{wc(j.content)}w</div>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); onDelete(j.id); }}
                      style={{ background: "none", border: "none", color: "#ff6b6b", fontSize: 14, cursor: "pointer", opacity: 0.4, padding: 4, transition: "opacity .2s" }}
                      onMouseEnter={e => e.currentTarget.style.opacity = "1"}
                      onMouseLeave={e => e.currentTarget.style.opacity = "0.4"}
                      title="Delete memory"
                    >
                      🗑
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

// --- CalendarView ---
export function CalendarView({ c, journals, onOpen }: { c: any; journals: JournalEntry[]; onOpen: (id: string) => void }) {
  const isMobile = window.innerWidth < 680;
  const [cal, setCal] = useState(new Date());
  const [filterType, setFilterType] = useState<JournalType | null>(null);
  const year = cal.getFullYear(),
    month = cal.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = ymd();

  const byDay = useMemo(() => {
    const m: Record<string, JournalEntry[]> = {};
    journals
      .filter((j) => !j.archived && j.content?.trim())
      .forEach((j) => {
        const d = ymd(j.updated);
        if (!m[d]) m[d] = [];
        m[d].push(j);
      });
    return m;
  }, [journals]);

  const writingDays = Object.keys(byDay).filter((d) => d.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`)).length;

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: isMobile ? "0 4px 80px" : "0 24px 80px", animation: "fadeUp .3s ease" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexDirection: isMobile ? "column" : "row", gap: isMobile ? 16 : 0 }}>
        <div className="ff-serif" style={{ fontSize: isMobile ? 32 : 36, fontWeight: 700, color: c.text }}>
          {cal.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn v="mb-ghost" onClick={() => setCal(new Date(year, month - 1, 1))} style={{ padding: isMobile ? "6px 12px" : "8px 16px", fontSize: 16, borderRadius: 12 }}>
            ‹
          </Btn>
          <Btn v="mb-ghost" onClick={() => setCal(new Date())} style={{ padding: isMobile ? "6px 12px" : "8px 16px", fontSize: 12, fontWeight: 700, borderRadius: 12 }}>
            Today
          </Btn>
          <Btn v="mb-ghost" onClick={() => setCal(new Date(year, month + 1, 1))} style={{ padding: isMobile ? "6px 12px" : "8px 16px", fontSize: 16, borderRadius: 12 }}>
            ›
          </Btn>
        </div>
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 20, justifyContent: isMobile ? "center" : "flex-start" }}>
        <Btn v={`mb-pill mb-ghost${!filterType ? " mb-sel" : ""}`} onClick={() => setFilterType(null)} style={{ fontSize: 10, fontWeight: 700, padding: "4px 10px", borderRadius: 20 }}>
          All
        </Btn>
        {JOURNAL_TYPES.map((t) => (
          <Btn key={t.id} v={`mb-pill mb-ghost${filterType === t.id ? " mb-sel" : ""}`} onClick={() => setFilterType(filterType === t.id ? null : t.id)} style={{ fontSize: 10, fontWeight: 700, padding: "4px 10px", borderRadius: 20 }}>
            <span style={{ color: t.color, marginRight: 4 }}>{t.icon}</span>
            {t.label}
          </Btn>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: isMobile ? 4 : 6, marginBottom: 8 }}>
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <div key={i} style={{ textAlign: "center", fontSize: 10, color: c.muted, letterSpacing: ".1em", padding: "4px 0", fontWeight: 700 }}>
            {d}
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: isMobile ? 4 : 6 }}>
        {Array.from({ length: firstDay }, (_, i) => (
          <div key={`e${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const d = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          let entries = byDay[d] || [];
          if (filterType) entries = entries.filter((j) => j.type === filterType);
          const isToday = d === today,
            has = entries.length > 0;
          const types = [...new Set(entries.map((j) => j.type))];
          return (
            <div
              key={day}
              onClick={() => {
                if (entries.length) {
                  onOpen(entries[0].id);
                }
              }}
              style={{
                aspectRatio: "1",
                borderRadius: isMobile ? 10 : 16,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 2,
                cursor: has ? "pointer" : "default",
                background: isToday ? `${c.accent}20` : has ? c.card : "transparent",
                border: `1px solid ${isToday ? c.accent : has ? c.border : "transparent"}`,
                transition: "all .2s",
                boxShadow: has ? "0 4px 12px rgba(0,0,0,0.02)" : "none",
              }}
            >
              <div style={{ fontSize: isMobile ? 12 : 14, fontWeight: isToday || has ? 700 : 400, color: isToday ? c.accent : has ? c.text : c.muted }}>{day}</div>
              {types.length > 0 && (
                <div style={{ display: "flex", gap: 2 }}>
                  {types.slice(0, 3).map((tid) => {
                    const t = JOURNAL_TYPES.find((x) => x.id === tid);
                    return <div key={tid} style={{ width: 4, height: 4, borderRadius: "50%", background: t?.color || c.accent }} />;
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 20, fontSize: 13, color: c.muted, textAlign: "center", letterSpacing: ".04em", fontWeight: 700 }}>
        {writingDays} writing day{writingDays !== 1 ? "s" : ""} this month ✨
      </div>
    </div>
  );
}

// --- HeatmapView ---
export function HeatmapView({ c, journals, streak, longestStr, onFilterDate }: { c: any; journals: JournalEntry[]; streak: number; longestStr: number; onFilterDate?: (date: string | null) => void }) {
  const isMobile = window.innerWidth < 680;
  const heatmap = useMemo(() => buildHeatmap(journals), [journals]);
  const totalWords = journals.reduce((a, j) => a + wc(j.content), 0);
  const today = new Date();
  const [tooltip, setTooltip] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const cells = useMemo(() => {
    const arr = [];
    const start = new Date(today);
    start.setDate(start.getDate() - 52 * 7);
    start.setDate(start.getDate() - start.getDay());
    for (let i = 0; i < 53 * 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      if (d > today) {
        arr.push(null);
        continue;
      }
      const key = ymd(d);
      arr.push({ date: key, count: heatmap[key] || 0, dom: d.getDate(), month: d.getMonth() });
    }
    return arr;
  }, [heatmap]);

  const maxCount = Math.max(...(Object.values(heatmap) as number[]), 1);

  const getCellColor = (count: number) => {
    if (!count) return c.inputBg;
    const t = count / maxCount;
    return accentRgba(c.accent, t < 0.25 ? 0.2 : t < 0.5 ? 0.45 : t < 0.75 ? 0.7 : 1);
  };

  const monthLabels = useMemo(() => {
    const labels: Record<number, string> = {};
    cells.forEach((cell, i) => {
      if (!cell) return;
      const col = Math.floor(i / 7);
      if (cell.dom === 1 || i === 0) {
        const name = new Date(cell.date + "T12:00").toLocaleDateString("en-US", { month: "short" });
        if (!labels[col]) labels[col] = name;
      }
    });
    return labels;
  }, [cells]);

  const handleCellClick = (cell: any) => {
    if (!cell || cell.count === 0) return;
    const newDate = selectedDate === cell.date ? null : cell.date;
    setSelectedDate(newDate);
    onFilterDate?.(newDate);
  };

  return (
    <div style={{ maxWidth: 840, margin: isMobile ? "0 auto" : "48px auto", padding: isMobile ? "0 16px 80px" : "0 28px 80px", animation: "fadeUp .3s ease" }}>
      <div className="ff-serif" style={{ fontSize: isMobile ? 32 : 42, fontWeight: 700, color: c.text, marginBottom: 8 }}>
        Emotional Landscape
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
        <div style={{ fontSize: 14, color: c.muted, fontStyle: "italic", opacity: 0.8 }}>A full year of your writing life in colors. Click a square to filter.</div>
        {selectedDate && (
          <Btn v="mb-ghost" onClick={() => handleCellClick({ date: selectedDate, count: 1 })} style={{ fontSize: 10, padding: "4px 12px" }}>
            Clear Filter: {selectedDate}
          </Btn>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2,1fr)" : "repeat(4,1fr)", gap: 12, marginBottom: 32 }}>
        {[
          { l: "Lifetime Words", v: totalWords.toLocaleString(), i: "✍️" },
          { l: "Journals", v: journals.filter((j) => !j.archived).length, i: "📖" },
          { l: "Current Streak", v: `${streak}d`, hi: streak > 0 ? "🔥" : null, i: "✨" },
          { l: "Longest Streak", v: `${longestStr}d`, i: "🏆" },
        ].map((s) => (
          <div key={s.l} style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 16, padding: "16px 18px", boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
            <div style={{ fontSize: 18, marginBottom: 8 }}>{s.i}</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
              <div className="ff-serif" style={{ fontSize: isMobile ? 24 : 32, fontWeight: 700, color: c.accent, lineHeight: 1 }}>
                {s.v}
              </div>
              {s.hi && <span style={{ fontSize: 18 }}>{s.hi}</span>}
            </div>
            <div style={{ fontSize: 10, color: c.muted, textTransform: "uppercase", letterSpacing: ".08em", marginTop: 6, fontWeight: 700 }}>{s.l}</div>
          </div>
        ))}
      </div>

      <div style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 16, padding: isMobile ? "16px" : "24px", overflowX: "auto", boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
        <div style={{ display: "grid", gridTemplateColumns: `32px repeat(53,14px)`, gap: 3, marginBottom: 6 }}>
          <div />
          {Array.from({ length: 53 }, (_, col) => (
            <div key={col} style={{ fontSize: 10, color: c.muted, textAlign: "left", letterSpacing: ".02em", overflow: "hidden", whiteSpace: "nowrap", fontWeight: 700, textTransform: "uppercase" }}>
              {monthLabels[col] || ""}
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: 4 }}>
          <div style={{ display: "grid", gridTemplateRows: "repeat(7,14px)", gap: 3, width: 28 }}>
            {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
              <div key={i} style={{ fontSize: 10, color: i % 2 === 0 ? "transparent" : c.muted, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 4, height: 14, fontWeight: 700 }}>
                {d}
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(53,14px)`, gridTemplateRows: "repeat(7,14px)", gap: 3 }}>
            {cells.map((cell, i) =>
              cell === null ? (
                <div key={i} />
              ) : (
                <div
                  key={i}
                  className="hm-cell"
                  onClick={() => handleCellClick(cell)}
                  style={{ 
                    width: 14, 
                    height: 14, 
                    borderRadius: 4, 
                    background: getCellColor(cell.count), 
                    transition: "all .2s",
                    cursor: cell.count > 0 ? "pointer" : "default",
                    border: selectedDate === cell.date ? `2px solid ${c.text}` : "none",
                    transform: selectedDate === cell.date ? "scale(1.2)" : "none"
                  }}
                  title={`${cell.date}: ${cell.count} words`}
                  onMouseEnter={() => setTooltip(cell)}
                  onMouseLeave={() => setTooltip(null)}
                />
              )
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 16, justifyContent: "flex-end" }}>
          <span style={{ fontSize: 11, color: c.muted, fontWeight: 700 }}>Less</span>
          {[0, 0.2, 0.45, 0.7, 1].map((op, i) => (
            <div key={i} style={{ width: 12, height: 12, borderRadius: 3, background: op === 0 ? c.inputBg : accentRgba(c.accent, op) }} />
          ))}
          <span style={{ fontSize: 11, color: c.muted, fontWeight: 700 }}>More</span>
        </div>

        {tooltip && (
          <div style={{ marginTop: 12, fontSize: 12, color: c.text, textAlign: "center", letterSpacing: ".03em", fontWeight: 700, animation: "fadeUp .2s ease" }}>
            {tooltip.date} · {tooltip.count} word{tooltip.count !== 1 ? "s" : ""} ✨
          </div>
        )}
      </div>
    </div>
  );
}

// --- TagBrowserView ---
export function TagBrowserView({ c, journals, onOpen, onDelete }: { c: any; journals: JournalEntry[]; onOpen: (id: string) => void; onDelete: (id: string) => void }) {
  const isMobile = window.innerWidth < 680;
  const [selected, setSelected] = useState<string | null>(null);
  const tagMap = useMemo(() => {
    const m: Record<string, JournalEntry[]> = {};
    journals
      .filter((j) => !j.archived)
      .forEach((j) => {
        (j.tags || []).forEach((t) => {
          if (!m[t]) m[t] = [];
          m[t].push(j);
        });
      });
    return m;
  }, [journals]);

  const tags = Object.keys(tagMap).sort();
  const entries = selected ? tagMap[selected] || [] : [];

  return (
    <div style={{ maxWidth: 740, margin: isMobile ? "0 auto" : "48px auto", padding: isMobile ? "0 16px 80px" : "0 28px 80px", animation: "fadeUp .3s ease" }}>
      <div className="ff-serif" style={{ fontSize: isMobile ? 32 : 42, fontWeight: 700, color: c.text, marginBottom: 8 }}>
        Tag Browser
      </div>
      <div style={{ fontSize: 14, color: c.muted, marginBottom: 32, fontStyle: "italic", opacity: 0.8 }}>
        {tags.length} tag{tags.length !== 1 ? "s" : ""} across your journals.
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 32 }}>
        {tags.map((t) => (
          <button
            key={t}
            onClick={() => setSelected(selected === t ? null : t)}
            style={{
              padding: isMobile ? "6px 14px" : "8px 18px",
              borderRadius: 20,
              border: `2px solid ${selected === t ? c.accent : c.border}`,
              background: selected === t ? `${c.accent}16` : c.card,
              color: selected === t ? c.accent : c.text,
              fontSize: isMobile ? 12 : 13,
              cursor: "pointer",
              transition: "all .2s",
              display: "flex",
              alignItems: "center", gap: 8,
              fontWeight: 700,
              boxShadow: selected === t ? `0 4px 12px ${c.accent}22` : "0 2px 6px rgba(0,0,0,0.02)",
            }}
          >
            <span style={{ fontSize: 11, opacity: 0.6 }}>#</span>
            {t}
            <span style={{ fontSize: 10, background: c.inputBg, borderRadius: 10, padding: "2px 6px", color: c.muted, fontWeight: 700 }}>{tagMap[t].length}</span>
          </button>
        ))}
        {!tags.length && <div style={{ color: c.muted, fontSize: 14, fontStyle: "italic", fontFamily: "'Outfit', sans-serif", opacity: 0.6 }}>No tags yet. Add tags to your journals to browse them here.</div>}
      </div>

      {selected && (
        <div style={{ animation: "fadeUp .2s ease" }}>
          <div style={{ fontSize: 11, color: c.muted, letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 16, fontWeight: 700 }}>
            {entries.length} journal{entries.length !== 1 ? "s" : ""} tagged #{selected}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {entries.map((j, i) => {
              const t = JOURNAL_TYPES.find((x) => x.id === j.type);
              const animClass = i % 2 === 0 ? "slide-in-left" : "slide-in-right";
              return (
                <div
                  key={j.id}
                  className={`ecard ${animClass}`}
                  onClick={() => onOpen(j.id)}
                  style={{ 
                    background: c.card, 
                    border: `1px solid ${c.border}`, 
                    borderRadius: 16, 
                    padding: isMobile ? "12px 16px" : "16px 20px", 
                    display: "flex", 
                    justifyContent: "space-between", 
                    alignItems: "center", 
                    boxShadow: "0 4px 12px rgba(0,0,0,0.02)", 
                    cursor: "pointer",
                    animationDelay: `${i * 0.05}s`
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                      <span style={{ color: t?.color || c.accent, fontSize: 16 }}>{t?.icon}</span>
                      <span style={{ fontSize: isMobile ? 14 : 15, fontWeight: 700, color: c.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{j.title}</span>
                    </div>
                    <div className="ff-lora" style={{ fontSize: 12, color: c.muted, fontStyle: "italic", opacity: 0.8 }}>
                      {j.content?.slice(0, 70).trim() || "Empty"}
                      {j.content?.length > 70 ? "…" : ""}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0, marginLeft: 16 }}>
                    <div style={{ fontSize: 10, color: c.muted, textAlign: "right", fontWeight: 600 }}>{timeAgo(j.updated)}</div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); onDelete(j.id); }}
                      style={{ background: "none", border: "none", color: "#ff6b6b", fontSize: 14, cursor: "pointer", opacity: 0.4, padding: 4, transition: "opacity .2s" }}
                      onMouseEnter={e => e.currentTarget.style.opacity = "1"}
                      onMouseLeave={e => e.currentTarget.style.opacity = "0.4"}
                      title="Delete memory"
                    >
                      🗑
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// --- YearInReviewView ---
export function YearInReviewView({ c, journals }: { c: any; journals: JournalEntry[] }) {
  const isMobile = window.innerWidth < 680;
  const [loading, setLoading] = useState(false);
  const [review, setReview] = useState<string | null>(null);
  const [year, setYear] = useState(new Date().getFullYear());
  const [activeTab, setActiveTab] = useState<"review" | "assistant">("review");
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [userInput, setUserInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const yearJournals = useMemo(() => journals.filter((j) => !j.archived && (j.content?.trim() || j.meta?.bullets) && new Date(j.created).getFullYear() === year), [journals, year]);

  const totalWords = yearJournals.reduce((a, j) => a + wc(j.content), 0);
  const totalEntries = yearJournals.length;

  const availableYears = [...new Set(journals.map((j) => new Date(j.created).getFullYear()))].sort((a, b) => b - a);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages]);

  const generate = async () => {
    if (!yearJournals.length) return;
    setLoading(true);
    try {
      const res = await generateYearReview(year, yearJournals);
      setReview(res);
    } catch (e) {
      setReview("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!userInput.trim() || isTyping) return;
    const msg = userInput.trim();
    setUserInput("");
    const newMessages = [...chatMessages, { role: "user" as const, content: msg }];
    setChatMessages(newMessages);
    setIsTyping(true);

    try {
      const res = await generateAssistantChatResponse(newMessages, journals);
      setChatMessages([...newMessages, { role: "assistant" as const, content: res }]);
    } catch (e) {
      setChatMessages([...newMessages, { role: "assistant" as const, content: "I'm having a bit of trouble connecting right now. Let's try again in a moment." }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div style={{ maxWidth: 680, margin: isMobile ? "0 auto" : "48px auto", padding: isMobile ? "0 16px 80px" : "0 28px 80px", animation: "fadeUp .3s ease" }}>
      <div style={{ display: "flex", alignItems: isMobile ? "flex-start" : "center", justifyContent: "space-between", marginBottom: 24, flexDirection: isMobile ? "column" : "row", gap: isMobile ? 16 : 0 }}>
        <div className="ff-serif" style={{ fontSize: isMobile ? 32 : 42, fontWeight: 700, color: c.text }}>
          Year in Review
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn v={activeTab === "review" ? "mb-sel" : "mb-ghost"} onClick={() => setActiveTab("review")} style={{ fontSize: 11, borderRadius: 12 }}>Yearly Review</Btn>
          <Btn v={activeTab === "assistant" ? "mb-sel" : "mb-ghost"} onClick={() => setActiveTab("assistant")} style={{ fontSize: 11, borderRadius: 12 }}>RVIVE Assistant</Btn>
        </div>
      </div>

      {activeTab === "review" ? (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: isMobile ? 13 : 15, color: c.muted, fontStyle: "italic", opacity: 0.8 }}>
              {totalEntries} entries · {totalWords.toLocaleString()} words written in {year}.
            </div>
            <select
              value={year}
              onChange={(e) => {
                setYear(Number(e.target.value));
                setReview(null);
              }}
              style={{ background: c.card, border: `2px solid ${c.border}`, borderRadius: 12, padding: "6px 12px", fontSize: 12, color: c.text, cursor: "pointer", fontWeight: 700, outline: "none" }}
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2,1fr)" : "repeat(3,1fr)", gap: 12, marginBottom: 32 }}>
            {[
              { l: "Entries", v: totalEntries, i: "📝" },
              { l: "Words Written", v: totalWords.toLocaleString(), i: "✍️" },
              { l: "Journal Types", v: [...new Set(yearJournals.map((j) => j.type))].length, i: "🌈" },
            ].map((s) => (
              <div key={s.l} style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 16, padding: "18px 20px", boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
                <div style={{ fontSize: 18, marginBottom: 8 }}>{s.i}</div>
                <div className="ff-serif" style={{ fontSize: isMobile ? 24 : 32, fontWeight: 700, color: c.accent, lineHeight: 1 }}>
                  {s.v}
                </div>
                <div style={{ fontSize: 10, color: c.muted, marginTop: 6, letterSpacing: ".08em", textTransform: "uppercase", fontWeight: 700 }}>{s.l}</div>
              </div>
            ))}
          </div>

          {!review && !loading && (
            <div style={{ textAlign: "center", padding: "48px 24px", background: c.card, border: `1px solid ${c.border}`, borderRadius: 24, marginBottom: 32, boxShadow: "0 8px 24px rgba(0,0,0,0.03)" }}>
              <div className="ff-serif" style={{ fontSize: 32, color: c.accent, marginBottom: 12, opacity: 0.6 }}>
                ✦
              </div>
              <div className="ff-lora" style={{ fontSize: 16, color: c.muted, fontStyle: "italic", lineHeight: 1.8, marginBottom: 24, padding: "0 20px" }}>
                Let MYHELPER read your {year} and write you a personal retrospective — your year in your own words, seen from the outside.
              </div>
              <Btn v={totalEntries < 3 ? "mb-dis" : "mb-primary"} disabled={totalEntries < 3} onClick={generate} style={{ padding: "12px 36px", fontSize: 14, fontWeight: 700, borderRadius: 16 }}>
                Generate My {year} Review ✨
              </Btn>
              {totalEntries < 3 && <div style={{ fontSize: 12, color: c.muted, marginTop: 12, fontWeight: 600 }}>Write at least 3 entries in {year} to generate a review.</div>}
            </div>
          )}

          {loading && (
            <div style={{ textAlign: "center", padding: "80px 20px" }}>
              <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 20 }}>
                {[0, 1, 2].map((i) => (
                  <span key={i} style={{ width: 10, height: 10, borderRadius: "50%", background: c.accent, display: "inline-block", animation: `dotPulse 1.2s ease ${i * 0.2}s infinite` }} />
                ))}
              </div>
              <div className="ff-lora" style={{ fontSize: 15, color: c.muted, fontStyle: "italic", fontWeight: 600 }}>
                Reading your year…
              </div>
            </div>
          )}

          {review && (
            <div style={{ animation: "fadeUp .3s ease" }}>
              <div style={{ background: c.card, border: `1px solid ${c.border}`, borderLeft: `3px solid ${c.accent}`, borderRadius: "0 12px 12px 0", padding: "28px 32px", marginBottom: 20 }}>
                <div className="ff-serif" style={{ fontSize: 11, color: c.accent, letterSpacing: ".16em", textTransform: "uppercase", marginBottom: 18 }}>
                  Your {year}
                </div>
                {review.split("\n\n").map((para, i) => (
                  <p key={i} className="ff-lora" style={{ fontSize: 15.5, lineHeight: 1.85, color: c.text, marginBottom: 16 }}>
                    {para}
                  </p>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Btn v="mb-ghost" onClick={() => setReview(null)} style={{ fontSize: 11 }}>
                  ↺ Regenerate
                </Btn>
                <Btn
                  v="mb-ghost"
                  onClick={() => {
                    const blob = new Blob([`RVIVE — Year in Review ${year}\n\n${review}`], { type: "text/plain" });
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(blob);
                    a.download = `mylov-${year}-review.txt`;
                    a.click();
                  }}
                  style={{ fontSize: 11 }}
                >
                  💾 Download
                </Btn>
              </div>
            </div>
          )}
        </>
      ) : (
        <div style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 24, height: "60vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 8px 32px rgba(0,0,0,0.03)", animation: "fadeUp .4s ease" }}>
          <div style={{ padding: "20px 24px", borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: "50%", background: `${c.accent}14`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🤖</div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: c.text }}>RVIVE Assistant</div>
              <div style={{ fontSize: 11, color: c.muted, letterSpacing: ".02em" }}>Your writing companion & guide</div>
            </div>
          </div>
          
          <div style={{ flex: 1, overflowY: "auto", padding: "24px", display: "flex", flexDirection: "column", gap: 16 }}>
            {chatMessages.length === 0 && (
              <div style={{ textAlign: "center", padding: "40px 20px", color: c.muted }}>
                <div style={{ fontSize: 32, marginBottom: 16 }}>✨</div>
                <div className="ff-lora" style={{ fontSize: 15, fontStyle: "italic", lineHeight: 1.6 }}>
                  "I've been quietly observing your journey through {year}. Ask me anything about your writing, your themes, or just say hello."
                </div>
              </div>
            )}
            {chatMessages.map((msg, i) => (
              <div key={i} style={{ alignSelf: msg.role === "user" ? "flex-end" : "flex-start", maxWidth: "85%" }}>
                <div style={{ 
                  padding: "12px 16px", 
                  borderRadius: msg.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                  background: msg.role === "user" ? c.accent : c.inputBg,
                  color: msg.role === "user" ? "#fff" : c.text,
                  fontSize: 14,
                  lineHeight: 1.6,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.02)"
                }}>
                  {msg.content}
                </div>
                <div style={{ fontSize: 9, color: c.muted, marginTop: 4, textAlign: msg.role === "user" ? "right" : "left", textTransform: "uppercase", letterSpacing: ".05em", fontWeight: 700 }}>
                  {msg.role === "user" ? "You" : "Assistant"}
                </div>
              </div>
            ))}
            {isTyping && (
              <div style={{ alignSelf: "flex-start", display: "flex", gap: 4, padding: "12px 16px", background: c.inputBg, borderRadius: "16px 16px 16px 4px" }}>
                {[0, 1, 2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: c.muted, animation: `dotPulse 1.2s infinite ${i * 0.2}s` }} />)}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div style={{ padding: "20px 24px", borderTop: `1px solid ${c.border}`, background: c.card }}>
            <div style={{ display: "flex", gap: 10 }}>
              <input 
                value={userInput}
                onChange={e => setUserInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSendMessage()}
                placeholder="Ask your assistant..."
                style={{ flex: 1, background: c.inputBg, border: `1px solid ${c.border}`, borderRadius: 12, padding: "12px 16px", fontSize: 14, color: c.text, outline: "none" }}
              />
              <Btn v="mb-primary" onClick={handleSendMessage} style={{ borderRadius: 12, padding: "0 20px" }}>Send</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
