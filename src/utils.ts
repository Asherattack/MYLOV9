import { JournalEntry } from "./types";

export const generateId = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

export const formatDate = (d: string | number | Date) => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export const ymd = (d: string | number | Date = new Date()) => new Date(d).toISOString().slice(0, 10);

export const timeAgo = (d: string | number | Date) => {
  const s = Date.now() - new Date(d).getTime();
  if (s < 60000) return "just now";
  if (s < 3600000) return Math.floor(s / 60000) + "m ago";
  if (s < 86400000) return Math.floor(s / 3600000) + "h ago";
  return Math.floor(s / 86400000) + "d ago";
};

export const wc = (t: string = "") => t.trim().split(/\s+/).filter(Boolean).length;

export const loadJSON = (k: string, d: any) => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch {
    return d;
  }
};

export const saveJSON = (k: string, v: any) => localStorage.setItem(k, JSON.stringify(v));

export function calcStreak(journals: JournalEntry[]) {
  const days = new Set(journals.filter(j => !j.archived && j.content?.trim()).map(j => ymd(j.updated)));
  let streak = 0, d = new Date();
  if (!days.has(ymd(d))) d.setDate(d.getDate() - 1);
  while (days.has(ymd(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function calcLongestStreak(journals: JournalEntry[]) {
  const days = [...new Set(journals.filter(j => !j.archived && j.content?.trim()).map(j => ymd(j.updated)))].sort();
  let best = 0, cur = 0, prev = null;
  for (const d of days) {
    if (prev) {
      const gap = (new Date(d).getTime() - new Date(prev).getTime()) / 86400000;
      cur = gap === 1 ? cur + 1 : 1;
    } else cur = 1;
    best = Math.max(best, cur);
    prev = d;
  }
  return best;
}

export function buildHeatmap(journals: JournalEntry[]) {
  const m: Record<string, number> = {};
  journals.filter(j => !j.archived).forEach(j => {
    const d = ymd(j.updated);
    m[d] = (m[d] || 0) + wc(j.content);
  });
  return m;
}

export function buildWordCloud(journals: JournalEntry[]) {
  const stop = new Set(["the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "of", "with", "i", "my", "me", "we", "is", "was", "it", "this", "that", "be", "been", "have", "had", "do", "did", "so", "as", "are", "were", "am", "very", "just", "also", "its", "their", "there", "then", "than", "more", "when", "from"]);
  const freq: Record<string, number> = {};
  journals.filter(j => j.type === "gratitude" && !j.archived).forEach(j => {
    (j.content || "").toLowerCase().split(/\W+/).filter(w => w.length > 3 && !stop.has(w)).forEach(w => {
      freq[w] = (freq[w] || 0) + 1;
    });
  });
  return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([word, count]) => ({ word, count }));
}

export function getOnThisDay(journals: JournalEntry[]) {
  const today = new Date();
  return journals.filter(j => {
    if (j.archived || !j.content?.trim()) return false;
    const d = new Date(j.created);
    return d.getMonth() === today.getMonth() && d.getDate() === today.getDate() && d.getFullYear() !== today.getFullYear();
  }).sort((a, b) => new Date(a.created).getTime() - new Date(b.created).getTime());
}

export function renderMarkdown(text: string) {
  if (!text) return "";
  let h = text
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/^### (.+)$/gm, "<h3>$1</h3>").replace(/^## (.+)$/gm, "<h2>$1</h2>").replace(/^# (.+)$/gm, "<h1>$1</h1>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/`(.+?)`/g, "<code>$1</code>")
    .replace(/^> (.+)$/gm, "<blockquote>$1</blockquote>").replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>)/gs, "<ul>$1</ul>").replace(/\n\n/g, "</p><p>").replace(/\n/g, "<br/>");
  return `<p>${h}</p>`;
}

export function accentRgba(hex: string, op: number) {
  const b = hex.replace("#", "");
  const r = parseInt(b.slice(0, 2), 16), g = parseInt(b.slice(2, 4), 16), bv = parseInt(b.slice(4, 6), 16);
  return `rgba(${r},${g},${bv},${op})`;
}
