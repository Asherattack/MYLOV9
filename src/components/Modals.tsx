import React, { useState, useRef } from "react";
import { JournalEntry, AiMode } from "../types";
import { JOURNAL_TYPES } from "../constants";
import { generateAiResponse } from "../services/geminiService";
import { Btn } from "./Common";
import { formatDate } from "../utils";

// --- ShareModal ---
export function ShareModal({ c, journal, onClose }: { c: any; journal: JournalEntry; onClose: () => void }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState("dark");
  const [copied, setCopied] = useState(false);

  const themes = [
    { id: "dark", bg: "#1a1916", text: "#e8e0d0", accent: "#9aab8c", label: "Night" },
    { id: "warm", bg: "#f2ede4", text: "#2a2420", accent: "#b07840", label: "Parchment" },
    { id: "sage", bg: "#1e2820", text: "#d8e8d0", accent: "#9aab8c", label: "Forest" },
    { id: "slate", bg: "#1a1e28", text: "#d0d8e8", accent: "#7a8fad", label: "Slate" },
  ];
  const th = themes.find((t) => t.id === theme) || themes[0];
  const tInfo = JOURNAL_TYPES.find((t) => t.id === journal.type);
  const preview = journal.content?.slice(0, 320).trim() || "";

  const copyText = () => {
    navigator.clipboard?.writeText(`${journal.title}\n\n${journal.content || ""}`).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,.6)",
        zIndex: 400,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: window.innerWidth < 680 ? 12 : 24,
        animation: "fadeIn .15s ease",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 580,
          maxHeight: "90vh",
          overflowY: "auto",
          background: c.card,
          border: `1px solid ${c.border}`,
          borderRadius: 14,
          boxShadow: "0 24px 72px rgba(0,0,0,.4)",
          animation: "fadeUp .2s ease",
        }}
      >
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div className="ff-serif" style={{ fontSize: 20, fontWeight: 300, color: c.text }}>
            Share Entry
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: c.muted, fontSize: 16, cursor: "pointer" }}>
            ✕
          </button>
        </div>

        <div style={{ padding: "12px 20px", display: "flex", gap: 8, borderBottom: `1px solid ${c.border}` }}>
          {themes.map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              style={{
                padding: "5px 12px",
                borderRadius: 14,
                border: `1px solid ${theme === t.id ? c.activeBorder : c.border}`,
                background: t.bg,
                color: t.text,
                fontSize: 11,
                cursor: "pointer",
                transition: "all .12s",
                outline: theme === t.id ? `2px solid ${c.accent}` : "none",
                outlineOffset: 2,
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div ref={cardRef} style={{ margin: window.innerWidth < 680 ? "12px" : "16px 20px", borderRadius: 12, padding: window.innerWidth < 680 ? "20px" : "32px 36px", background: th.bg, color: th.text, fontFamily: "'Lora',Georgia,serif" }}>
          <div
            style={{
              fontSize: 10,
              letterSpacing: ".18em",
              textTransform: "uppercase",
              color: th.accent,
              marginBottom: 14,
              fontFamily: "'DM Sans',sans-serif",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <span>{tInfo?.icon}</span>
            {tInfo?.label} · {formatDate(journal.created)}
          </div>
          <div style={{ fontSize: window.innerWidth < 680 ? 18 : 22, fontWeight: 300, fontFamily: "'Cormorant Garamond',serif", letterSpacing: ".02em", marginBottom: 16, color: th.text }}>{journal.title}</div>
          <div style={{ fontSize: window.innerWidth < 680 ? 13 : 14, lineHeight: 1.85, color: th.text, opacity: 0.88 }}>
            {preview}
            {journal.content?.length > 320 ? "…" : ""}
          </div>
          <div
            style={{
              marginTop: 20,
              paddingTop: 14,
              borderTop: `1px solid ${th.accent}28`,
              fontSize: 10,
              color: th.accent,
              letterSpacing: ".12em",
              textTransform: "uppercase",
              fontFamily: "'DM Sans',sans-serif",
            }}
          >
            RVIVE
          </div>
        </div>

        <div style={{ padding: "12px 20px 18px", display: "flex", gap: 8 }}>
          <Btn v="mb-primary" onClick={copyText} style={{ flex: 1, justifyContent: "center", fontSize: 12 }}>
            {copied ? "✓ Copied!" : "Copy text"}
          </Btn>
          <Btn v="mb-ghost" onClick={onClose} style={{ fontSize: 12 }}>
            Close
          </Btn>
        </div>
      </div>
    </div>
  );
}

// --- AiChatPanel ---
export function AiChatPanel({ c, journal, onClose, journals }: { c: any; journal: JournalEntry | undefined; onClose: () => void; journals: JournalEntry[] }) {
  const isMobile = window.innerWidth < 680;
  const [messages, setMessages] = React.useState<{ role: "user" | "assistant"; content: string }[]>([
    {
      role: "assistant",
      content: journal
        ? `Hello. I'm your RVIVE HELPER, your writing companion for *${journal.title}*.\n\nI can help you explore what you've written, suggest where to take your thoughts, or just talk through whatever is on your mind. What would you like to work on?`
        : `Hello. I'm your RVIVE HELPER, your writing companion in RVIVE.\n\nI can help you reflect, explore ideas, work through writer's block, or talk about any of your journals. What's on your mind?`,
    },
  ]);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [mode, setMode] = React.useState<AiMode>("companion");
  const bottomRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);
  React.useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const MODES: { id: AiMode; label: string; desc: string }[] = [
    { id: "companion", label: "Chat", desc: "Open conversation about your writing life" },
    { id: "reflect", label: "Reflect", desc: "Guided reflection on what you've written" },
    { id: "unstuck", label: "Unstuck", desc: "Help if you don't know what to write next" },
    { id: "analyse", label: "Analyse", desc: "Patterns, themes & insights in your writing" },
  ];

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");

    const userMsg = { role: "user" as const, content: text };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setLoading(true);

    try {
      const reply = await generateAiResponse(updatedMessages, mode, journal, journals);
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (e) {
      setMessages((prev) => [...prev, { role: "assistant", content: "Something went wrong reaching the AI. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const clearChat = () => setMessages([messages[0]]);

  const QUICK_PROMPTS: Record<AiMode, string[]> = {
    companion: ["What should I write about today?", "I feel stuck lately", "What have I been thinking about?"],
    reflect: ["Help me reflect on what I wrote", "What themes do you notice?", "What am I not saying?"],
    unstuck: ["I don't know how to start", "Give me a prompt", "What's a small step I can take?"],
    analyse: ["Analyse my writing patterns", "What emotions recur most?", "What am I growing through?"],
  };

  const renderAiText = (text: string) => {
    const parts = text.split(/(\*[^*]+\*|_[^_]+_)/g);
    return parts.map((part, i) => {
      if ((part.startsWith("*") && part.endsWith("*")) || (part.startsWith("_") && part.endsWith("_"))) {
        return <em key={i}>{part.slice(1, -1)}</em>;
      }
      return part;
    });
  };

  return (
    <div
      style={{
        position: "fixed",
        bottom: 0,
        right: 0,
        width: isMobile ? "100%" : 360,
        height: isMobile ? "calc(100% - 60px)" : "100vh",
        background: c.sidebar,
        borderLeft: isMobile ? "none" : `1px solid ${c.border}`,
        borderTop: isMobile ? `1px solid ${c.border}` : "none",
        display: "flex",
        flexDirection: "column",
        zIndex: 200,
        animation: isMobile ? "fadeUp .2s ease" : "chatIn .2s ease",
        fontFamily: "'DM Sans',system-ui,sans-serif",
        boxShadow: isMobile ? "0 -4px 20px rgba(0,0,0,.18)" : "-4px 0 20px rgba(0,0,0,.18)",
      }}
    >
      {/* Header */}
      <div style={{ padding: "14px 16px 12px", borderBottom: `1px solid ${c.border}`, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: "50%",
                background: c.activeItem,
                border: `1px solid ${c.activeBorder}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 12,
                color: c.accent,
                flexShrink: 0,
              }}
            >
              ✦
            </div>
            <div>
              <div className="ff-serif" style={{ fontSize: 16, fontWeight: 300, color: c.accent, letterSpacing: ".18em" }}>
                RVIVE HELPER
              </div>
              <div style={{ fontSize: 9.5, color: c.muted, letterSpacing: ".05em" }}>
                {journal ? `Aware of: ${journal.title.slice(0, 22)}${journal.title.length > 22 ? "…" : ""}` : "No journal open"}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            <button
              onClick={clearChat}
              title="Clear chat"
              style={{
                width: 26,
                height: 26,
                borderRadius: 5,
                background: "transparent",
                border: `1px solid ${c.border}`,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 11,
                color: c.muted,
                transition: "all .12s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = c.inputBg;
                e.currentTarget.style.color = c.textSoft;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.color = c.muted;
              }}
            >
              ↺
            </button>
            <button
              onClick={onClose}
              title="Close"
              style={{
                width: 26,
                height: 26,
                borderRadius: 5,
                background: "transparent",
                border: `1px solid ${c.border}`,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 12,
                color: c.muted,
                transition: "all .12s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = c.inputBg;
                e.currentTarget.style.color = c.textSoft;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.color = c.muted;
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Mode selector */}
        <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              title={m.desc}
              style={{
                padding: "3px 9px",
                borderRadius: 12,
                border: `1px solid ${mode === m.id ? c.activeBorder : c.border}`,
                background: mode === m.id ? c.activeItem : c.inputBg,
                color: mode === m.id ? c.accent : c.muted,
                fontSize: 10.5,
                cursor: "pointer",
                transition: "all .12s",
                letterSpacing: ".03em",
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "14px 14px 8px", display: "flex", flexDirection: "column", gap: 10 }}>
        {messages.map((msg, i) => (
          <div key={i} style={{ animation: msg.role === "user" ? "slideInRight .3s ease" : "slideInLeft .3s ease", display: "flex", flexDirection: "column", alignItems: msg.role === "user" ? "flex-end" : "flex-start" }}>
            <div
              className={msg.role === "user" ? "ai-msg-user" : "ai-msg-ai"}
              style={{
                maxWidth: "88%",
                padding: "9px 12px",
                background: msg.role === "user" ? c.activeItem : c.card,
                border: `1px solid ${msg.role === "user" ? c.activeBorder : c.border}`,
                fontSize: 13,
                lineHeight: 1.65,
                color: msg.role === "user" ? c.text : c.text,
                fontFamily: msg.role === "assistant" ? "'Lora',Georgia,serif" : "'DM Sans',system-ui,sans-serif",
              }}
            >
              {msg.role === "assistant"
                ? msg.content.split("\n").map((line, li) => (
                    <span key={li}>
                      {li > 0 && <br />}
                      {renderAiText(line)}
                    </span>
                  ))
                : msg.content}
            </div>
            <div style={{ fontSize: 9, color: c.muted, marginTop: 3, paddingLeft: 2, paddingRight: 2 }}>{msg.role === "assistant" ? "RVIVE HELPER" : "You"}</div>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div style={{ display: "flex", alignItems: "flex-start", gap: 0 }}>
            <div className="ai-msg-ai" style={{ padding: "10px 14px", background: c.card, border: `1px solid ${c.border}`, display: "flex", gap: 4, alignItems: "center" }}>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: "50%",
                    background: c.accent,
                    display: "inline-block",
                    animation: `dotPulse 1.2s ease ${i * 0.2}s infinite`,
                  }}
                />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick prompts */}
      {messages.length <= 2 && (
        <div style={{ padding: "0 12px 8px", display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ fontSize: 9, color: c.muted, letterSpacing: ".08em", textTransform: "uppercase", marginBottom: 2 }}>Quick starts</div>
          {QUICK_PROMPTS[mode].map((qp) => (
            <button
              key={qp}
              onClick={() => {
                setInput(qp);
                setTimeout(() => send(), 0);
              }}
              style={{
                textAlign: "left",
                padding: "7px 10px",
                borderRadius: 7,
                background: c.inputBg,
                border: `1px solid ${c.border}`,
                color: c.textSoft,
                fontSize: 11.5,
                cursor: "pointer",
                fontFamily: "'Lora',serif",
                fontStyle: "italic",
                transition: "all .12s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = c.accent;
                e.currentTarget.style.color = c.text;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = c.border;
                e.currentTarget.style.color = c.textSoft;
              }}
            >
              {qp}
            </button>
          ))}
        </div>
      )}

      {/* Input area */}
      <div style={{ padding: "10px 12px 14px", borderTop: `1px solid ${c.border}`, flexShrink: 0 }}>
        <div
          style={{ display: "flex", alignItems: "flex-end", gap: 7, background: c.inputBg, border: `1px solid ${c.border}`, borderRadius: 9, padding: "8px 10px", transition: "border-color .14s" }}
          onFocusCapture={(e) => (e.currentTarget.style.borderColor = c.accent)}
          onBlurCapture={(e) => (e.currentTarget.style.borderColor = c.border)}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Write something… (Enter to send)"
            rows={1}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              resize: "none",
              fontSize: 13,
              color: c.text,
              lineHeight: 1.55,
              fontFamily: "'DM Sans',system-ui,sans-serif",
              maxHeight: 100,
              overflowY: "auto",
              minHeight: 20,
            }}
            onInput={(e: any) => {
              e.target.style.height = "auto";
              e.target.style.height = Math.min(e.target.scrollHeight, 100) + "px";
            }}
          />
          <button
            onClick={send}
            disabled={!input.trim() || loading}
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              background: input.trim() && !loading ? c.accent : c.border,
              border: "none",
              cursor: input.trim() && !loading ? "pointer" : "default",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              fontSize: 14,
              color: "#fff",
              transition: "all .13s",
            }}
          >
            ↑
          </button>
        </div>
        <div style={{ fontSize: 9, color: c.muted, marginTop: 5, textAlign: "center", letterSpacing: ".04em" }}>Shift+Enter for new line · RVIVE HELPER reads your open journal</div>
      </div>
    </div>
  );
}
