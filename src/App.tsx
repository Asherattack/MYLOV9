import React, { useState, useEffect, useRef, useMemo } from "react";
import { JournalEntry, Mood, JournalType, AiMode, ThemeId, Reflection } from "./types";
import { STORAGE_KEY, MOODS_KEY, PREFS_KEY, JOURNAL_TYPES, MOODS, THEMES } from "./constants";
import { generateId, loadJSON, saveJSON, ymd, calcStreak, getOnThisDay, formatDate, wc, timeAgo } from "./utils";
import { Btn, AmbientPlayer, WordGoalWidget, SaveDot, OnThisDayWidget } from "./components/Common";
import { EmptyState, NewJournalView, DashboardView, CalendarView, HeatmapView, TagBrowserView, YearInReviewView } from "./components/Views";
import { EditorView } from "./components/Editor";
import { AiChatPanel, ShareModal } from "./components/Modals";
import { auth, db, googleProvider, isFirebaseConfigured } from "./firebase";
import { signInWithPopup, signOut, onAuthStateChanged, User } from "firebase/auth";
import { collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, query, orderBy, where, getDocs, limit } from "firebase/firestore";
import { generateSoulMirror } from "./services/geminiService";

export default function App() {
  // --- Auth State ---
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // --- State ---
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [moods, setMoods] = useState<Mood[]>([]);
  const [prefs, setPrefs] = useState(() => loadJSON(PREFS_KEY, { theme: "matcha" as ThemeId, focusMode: false, typewriter: false, wordGoal: 500, sentFocus: false }));
  const [view, setView] = useState<"dash" | "list" | "cal" | "heat" | "tags" | "year" | "edit">("dash");
  const [curId, setCurId] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [shareId, setShareId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [reflection, setReflection] = useState<Reflection | null>(null);
  const [isGeneratingReflection, setIsGeneratingReflection] = useState(false);
  const [filterDate, setFilterDate] = useState<string | null>(null);

  // --- Refs for Canvas ---
  const sketchRef = useRef<HTMLCanvasElement>(null);
  const artRef = useRef<HTMLCanvasElement>(null);
  const [brushColor, setBrushColor] = useState("#9aab8c");
  const [brushSize, setBrushSize] = useState(4);
  const [sketchTool, setSketchTool] = useState<"pen" | "brush" | "eraser">("pen");
  const [sketchBg, setSketchBg] = useState("transparent");

  // --- Derived ---
  const curJournal = useMemo(() => journals.find(j => j.id === curId), [journals, curId]);
  const streak = useMemo(() => calcStreak(journals), [journals]);
  const c = THEMES[prefs.theme] || THEMES.light;
  const filtered = useMemo(() => {
    let res = [...journals];
    if (filterDate) res = res.filter(j => ymd(j.updated) === filterDate);
    if (search) {
      const s = search.toLowerCase();
      res = res.filter(j => j.title.toLowerCase().includes(s) || j.content?.toLowerCase().includes(s) || j.tags?.some(t => t.includes(s)));
    }
    return res.sort((a, b) => b.created - a.created);
  }, [journals, search, filterDate]);

  const onThisDayEntry = useMemo(() => {
    const entries = getOnThisDay(journals);
    return entries.length > 0 ? entries[0] : null;
  }, [journals]);

  // --- Auth Effect ---
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  // --- Firestore Sync ---
  useEffect(() => {
    if (!user || !db) {
      setJournals([]);
      setMoods([]);
      return;
    }

    const jRef = collection(db, "users", user.uid, "journals");
    const mRef = collection(db, "users", user.uid, "moods");

    const unsubJ = onSnapshot(query(jRef, orderBy("created", "desc")), (snap) => {
      setJournals(snap.docs.map(d => ({ ...d.data(), id: d.id } as JournalEntry)));
    });

    const unsubM = onSnapshot(mRef, (snap) => {
      setMoods(snap.docs.map(d => d.data() as Mood));
    });

    // Fetch reflection
    const rRef = collection(db, "users", user.uid, "reflections");
    const unsubR = onSnapshot(query(rRef, orderBy("date", "desc"), limit(1)), (snap) => {
      if (!snap.empty) setReflection(snap.docs[0].data() as Reflection);
    });

    return () => { unsubJ(); unsubM(); unsubR(); };
  }, [user]);

  // --- Window Resize ---
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => { saveJSON(PREFS_KEY, prefs); }, [prefs]);

  // --- Handlers ---
  const login = async () => {
    if (!auth || loginLoading) return;
    setAuthError(null);
    setLoginLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("Login Error:", error);
      if (error.code === "auth/configuration-not-found") {
        setAuthError("Google Sign-In is not enabled in your Firebase project. Please enable it in the Firebase Console.");
      } else if (error.code === "auth/unauthorized-domain") {
        setAuthError("This domain is not authorized in your Firebase project. Please add it to 'Authorized domains' in Firebase Auth settings.");
      } else if (error.code === "auth/cancelled-popup-request") {
        // Ignore this error, it just means a previous request was cancelled
        console.log("Popup request cancelled by a newer request.");
      } else if (error.code === "auth/popup-closed-by-user") {
        setAuthError("The login popup was closed before finishing. Please try again.");
      } else if (error.code === "auth/popup-blocked") {
        setAuthError("The login popup was blocked by your browser. Please allow popups for this site.");
      } else {
        setAuthError(error.message || "An error occurred during login.");
      }
    } finally {
      setLoginLoading(false);
    }
  };
  const logout = () => {
    if (!auth) return;
    signOut(auth);
  };

  const addJournal = async (type: JournalType) => {
    if (!user || !db) return;
    const id = generateId();
    const newJ: JournalEntry = { id, type, title: "Untitled Entry", content: "", created: Date.now(), updated: Date.now(), tags: [], meta: {}, archived: false, pinned: false };
    await setDoc(doc(db, "users", user.uid, "journals", id), newJ);
    setCurId(id);
    setView("edit");
  };

  const updateJournal = async (id: string, upd: Partial<JournalEntry>) => {
    if (!user || !db) return;
    setSaving(true);
    await updateDoc(doc(db, "users", user.uid, "journals", id), { ...upd, updated: Date.now() });
    setTimeout(() => setSaving(false), 800);
  };

  const deleteJournal = async (id: string) => {
    if (!user || !db) return;
    if (window.confirm("Are you sure you want to permanently delete this memory?")) {
      try {
        setSaving(true);
        await deleteDoc(doc(db, "users", user.uid, "journals", id));
        if (curId === id) { setCurId(null); setView("dash"); }
        setSaving(false);
      } catch (error) {
        console.error("Delete Error:", error);
        alert("Failed to delete memory. Please try again.");
        setSaving(false);
      }
    }
  };

  const saveCanvas = () => {
    if (!curId) return;
    const canvas = curJournal?.type === "sketch" ? sketchRef.current : artRef.current;
    if (canvas) {
      const data = canvas.toDataURL();
      updateJournal(curId, { meta: { ...curJournal?.meta, canvasData: data } });
    }
  };

  const handleMood = async (mId: string) => {
    if (!user || !db) return;
    const today = ymd(new Date());
    const mRef = doc(db, "users", user.uid, "moods", today);
    await setDoc(mRef, { date: today, moodId: mId });
  };

  const handleGenerateReflection = async () => {
    if (!user || !db || isGeneratingReflection) return;
    setIsGeneratingReflection(true);
    const res = await generateSoulMirror(journals);
    if (res) {
      await setDoc(doc(db, "users", user.uid, "reflections", res.id), res);
      setReflection(res);
    }
    setIsGeneratingReflection(false);
  };

  const cycleTheme = () => {
    const keys = Object.keys(THEMES) as ThemeId[];
    const idx = keys.indexOf(prefs.theme);
    const next = keys[(idx + 1) % keys.length];
    setPrefs({ ...prefs, theme: next });
  };

  if (authLoading) return (
    <div style={{ height: "100vh", background: c.bg, display: "flex", alignItems: "center", justifyContent: "center", color: c.text }}>
      <div className="ff-serif" style={{ fontSize: 24, animation: "pulse 2s infinite" }}>☁️ Loading Sanctuary...</div>
    </div>
  );

  if (!isFirebaseConfigured) return (
    <div style={{ height: "100vh", background: c.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: c.text, fontFamily: "'Outfit', sans-serif", padding: 24, textAlign: "center" }}>
      <div style={{ background: c.card, padding: isMobile ? "32px 20px" : "40px", borderRadius: 32, border: `1px solid ${c.border}`, maxWidth: 500, width: "100%", boxShadow: "0 20px 40px rgba(0,0,0,0.05)" }}>
        <div style={{ fontSize: isMobile ? 36 : 48, marginBottom: 24 }}>⚙️</div>
        <h2 className="ff-serif" style={{ fontSize: isMobile ? 24 : 32, marginBottom: 16 }}>Final Steps Required</h2>
        <p style={{ color: c.muted, marginBottom: 24, lineHeight: 1.6, fontSize: isMobile ? 14 : 16 }}>
          I've added your keys to the code, but you need to enable Google Sign-In in your <strong>Firebase Console</strong> to finish:
        </p>
        <div style={{ textAlign: "left", background: c.inputBg, padding: 20, borderRadius: 16, fontSize: isMobile ? 12 : 14, color: c.text, marginBottom: 24 }}>
          <ol style={{ paddingLeft: 20, margin: 0 }}>
            <li style={{ marginBottom: 12 }}>Go to <strong>Authentication</strong> {" > "} <strong>Sign-in method</strong>.</li>
            <li style={{ marginBottom: 12 }}>Click <strong>Add new provider</strong> and select <strong>Google</strong>.</li>
            <li style={{ marginBottom: 12 }}>Enable it, choose a support email, and click <strong>Save</strong>.</li>
            <li>Go to <strong>Settings</strong> {" > "} <strong>Authorized domains</strong> and add: <br/>
              <code style={{ background: c.bg, padding: "2px 4px", borderRadius: 4, fontSize: 11 }}>{window.location.hostname}</code>
            </li>
          </ol>
        </div>
        <Btn v="mb-primary" onClick={() => window.location.reload()} style={{ width: "100%", justifyContent: "center", padding: "14px", borderRadius: 16, fontWeight: 700 }}>
          I've done this, refresh app ✨
        </Btn>
      </div>
    </div>
  );

  if (!user) return (
    <div style={{ height: "100vh", background: c.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: c.text, fontFamily: "'Outfit', sans-serif", padding: 24, position: "relative", overflow: "hidden" }}>
      {/* Dreamy Background Elements */}
      <div style={{ position: "absolute", top: "-10%", left: "-10%", width: "40%", height: "40%", background: `${c.accent}22`, borderRadius: "50%", filter: "blur(80px)", zIndex: 0 }} />
      <div style={{ position: "absolute", bottom: "-10%", right: "-10%", width: "50%", height: "50%", background: `${c.accent}11`, borderRadius: "50%", filter: "blur(100px)", zIndex: 0 }} />
      
      <div style={{ 
        background: c.card, 
        padding: isMobile ? "40px 24px" : "56px 48px", 
        borderRadius: 40, 
        boxShadow: "0 24px 64px rgba(0,0,0,0.06)", 
        border: `1px solid ${c.border}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: "100%",
        maxWidth: 440,
        animation: "fadeUp .6s cubic-bezier(0.16, 1, 0.3, 1)",
        textAlign: "center",
        position: "relative",
        zIndex: 1,
        backdropFilter: "blur(8px)"
      }}>
        <div style={{ 
          width: 80, 
          height: 80, 
          borderRadius: 24, 
          background: `linear-gradient(135deg, ${c.accent}, #A8C99B)`, 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "center", 
          fontSize: 40, 
          marginBottom: 32, 
          boxShadow: `0 12px 32px ${c.accent}66`,
          animation: "float 4s ease-in-out infinite"
        }}>🍵</div>
        
        <h1 className="ff-serif" style={{ fontSize: isMobile ? 40 : 48, fontWeight: 800, color: c.text, marginBottom: 12, letterSpacing: "-0.03em", lineHeight: 1 }}>RVIVE</h1>
        <p style={{ fontSize: 16, color: c.muted, marginBottom: 40, fontWeight: 600, maxWidth: 280, lineHeight: 1.5 }}>
          Your private, zen-like sanctuary for thoughts and memories.
        </p>
        
        <Btn 
          v="mb-primary" 
          onClick={login} 
          disabled={loginLoading}
          style={{ width: "100%", justifyContent: "center", padding: "18px", borderRadius: 20, fontSize: 17, fontWeight: 800, boxShadow: `0 8px 24px ${c.accent}44`, opacity: loginLoading ? 0.7 : 1 }}
        >
          {loginLoading ? "Opening Sanctuary... 🍵" : "Sign in with Google 🍵"}
        </Btn>
        
        {authError && (
          <div style={{ marginTop: 20, padding: 12, borderRadius: 12, background: "#ff6b6b22", border: "1px solid #ff6b6b44", color: "#ff6b6b", fontSize: 13, fontWeight: 600, lineHeight: 1.4 }}>
            ⚠️ {authError}
            <div style={{ marginTop: 8, fontSize: 11, opacity: 0.8 }}>
              Check your Firebase Console {" > "} Authentication {" > "} Sign-in method.
            </div>
          </div>
        )}
        
        <div style={{ marginTop: 32, display: "flex", gap: 16, justifyContent: "center" }}>
          {["🔒 Secure", "☁️ Synced", "✨ AI-Powered"].map(tag => (
            <span key={tag} style={{ fontSize: 11, color: c.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".05em", opacity: 0.8 }}>{tag}</span>
          ))}
        </div>
      </div>
      
      <p style={{ position: "absolute", bottom: 32, fontSize: 13, color: c.muted, fontWeight: 600, opacity: 0.6 }}>
        Made with love for your inner world.
      </p>
    </div>
  );

  return (
    <div style={{ 
      background: c.bg, 
      color: c.text, 
      minHeight: "100vh", 
      display: "flex", 
      flexDirection: isMobile ? "column" : "row",
      transition: "background .3s, color .3s", 
      fontFamily: "'Outfit', sans-serif" 
    }}>
      {/* Sidebar (Desktop) */}
      {!prefs.focusMode && !isMobile && (
        <aside style={{ width: 280, borderRight: `1px solid ${c.border}`, display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "100vh", zIndex: 100, background: c.card, boxShadow: "4px 0 24px rgba(0,0,0,0.02)" }}>
          <div style={{ padding: "32px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 12, background: c.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, boxShadow: `0 4px 12px ${c.accent}44`, color: "#fff" }}>🍵</div>
              <div className="ff-serif" style={{ fontSize: 24, fontWeight: 700, color: c.text, letterSpacing: "-0.02em" }}>RVIVE</div>
            </div>
          </div>

          <div style={{ padding: "0 16px 16px" }}>
            <Btn v="mb-primary" onClick={() => setView("dash")} style={{ width: "100%", justifyContent: "center", marginBottom: 16, padding: "12px", borderRadius: 16, fontWeight: 700 }}>+ New Entry</Btn>
            <div style={{ position: "relative" }}>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search memories…"
                style={{ width: "100%", padding: "10px 14px 10px 36px", borderRadius: 12, background: c.inputBg, border: `1px solid ${c.border}`, fontSize: 13, color: c.text, outline: "none" }} />
              <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", opacity: .4, fontSize: 16 }}>🔍</span>
            </div>
          </div>

          <nav style={{ flex: 1, overflowY: "auto", padding: "0 16px" }}>
            <div style={{ fontSize: 11, color: c.muted, letterSpacing: ".12em", textTransform: "uppercase", padding: "16px 16px 12px", fontWeight: 700 }}>Library</div>
            {[
              { id: "dash", label: "Dashboard", icon: "🏠" },
              { id: "list", label: "All Entries", icon: "📖" },
              { id: "cal", label: "Calendar", icon: "📅" },
              { id: "heat", label: "Heatmap", icon: "🔥" },
              { id: "tags", label: "Tags", icon: "🏷️" },
              { id: "year", label: "Year in Review", icon: "✨" },
            ].map(n => (
              <button key={n.id} onClick={() => setView(n.id as any)}
                style={{ 
                  width: "100%", 
                  display: "flex", 
                  alignItems: "center", 
                  gap: 12, 
                  padding: "12px 16px", 
                  borderRadius: 16, 
                  background: view === n.id ? `${c.accent}16` : "transparent", 
                  color: view === n.id ? c.accent : c.text, 
                  border: "none", 
                  cursor: "pointer", 
                  fontSize: 14, 
                  transition: "all .2s", 
                  textAlign: "left",
                  fontWeight: view === n.id ? 700 : 600,
                  marginBottom: 4
                }}>
                <span style={{ fontSize: 18, opacity: view === n.id ? 1 : 0.7 }}>{n.icon}</span> {n.label}
              </button>
            ))}

            {journals.length > 0 && (
              <>
                <div style={{ fontSize: 11, color: c.muted, letterSpacing: ".12em", textTransform: "uppercase", padding: "24px 16px 12px", fontWeight: 700 }}>Recent</div>
                {journals.slice(0, 5).map(j => (
                  <button key={j.id} onClick={() => { setCurId(j.id); setView("edit"); }}
                    style={{ 
                      width: "100%", 
                      display: "flex", 
                      alignItems: "center", 
                      gap: 12, 
                      padding: "10px 16px", 
                      borderRadius: 12, 
                      background: curId === j.id && view === "edit" ? `${c.accent}12` : "transparent", 
                      color: curId === j.id && view === "edit" ? c.accent : c.muted, 
                      border: "none", 
                      cursor: "pointer", 
                      fontSize: 13, 
                      transition: "all .2s", 
                      textAlign: "left",
                      fontWeight: 600,
                      marginBottom: 2
                    }}>
                    <span style={{ fontSize: 14, opacity: 0.6 }}>{JOURNAL_TYPES.find(t => t.id === j.type)?.icon}</span>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{j.title}</span>
                  </button>
                ))}
              </>
            )}
            
            <div style={{ padding: "24px 16px 12px", borderTop: `1px solid ${c.border}`, marginTop: 24 }}>
              <div style={{ fontSize: 11, color: c.muted, letterSpacing: ".12em", textTransform: "uppercase", fontWeight: 700, marginBottom: 8 }}>About Me</div>
              {/* Empty section as requested */}
            </div>
          </nav>

          <div style={{ padding: 20, borderTop: `1px solid ${c.border}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <img src={user.photoURL || ""} alt={user.displayName || ""} style={{ width: 32, height: 32, borderRadius: "50%" }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: c.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.displayName}</div>
                <button onClick={logout} style={{ fontSize: 11, color: "#ff6b6b", background: "none", border: "none", cursor: "pointer", padding: 0 }}>Sign Out</button>
              </div>
            </div>
            <AmbientPlayer c={c} />
            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <button onClick={() => setPrefs({ ...prefs, dm: !prefs.dm })} style={{ flex: 1, padding: "10px", borderRadius: 4, background: c.inputBg, border: `1px solid ${c.border}`, cursor: "pointer", fontSize: 16, transition: "all .2s" }}>{prefs.dm ? "☀️" : "🌙"}</button>
              <button onClick={() => setPrefs({ ...prefs, theme: prefs.theme === 'neon' ? 'matcha' : 'neon' })} 
                style={{ flex: 1, padding: "10px", borderRadius: 4, background: c.inputBg, border: `1px solid ${c.border}`, cursor: "pointer", fontSize: 16, transition: "all .2s", color: c.text }}>
                {prefs.theme === 'neon' ? "🍵" : "⚡"}
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Main Content */}
      <main style={{ flex: 1, position: "relative", overflowY: "auto", height: isMobile ? "calc(100vh - 70px)" : "100vh", paddingBottom: isMobile ? 20 : 0 }}>
        {/* Top Bar */}
        <header style={{ height: isMobile ? 70 : 80, display: "flex", alignItems: "center", justifyContent: "space-between", padding: isMobile ? "0 20px" : "0 40px", position: "sticky", top: 0, zIndex: 90, background: `${c.bg}cc`, backdropFilter: "blur(16px)", borderBottom: view === "edit" ? "none" : `1px solid ${c.border}` }}>
          <div>
            {view === "edit" && (
              <div style={{ display: "flex", alignItems: "center", gap: isMobile ? 8 : 16 }}>
                <button onClick={() => { saveCanvas(); setView("list"); }} style={{ background: "none", border: "none", color: c.muted, cursor: "pointer", fontSize: isMobile ? 20 : 24, display: "flex", alignItems: "center", transition: "color .2s" }}>←</button>
                <input value={curJournal?.title || ""} onChange={e => updateJournal(curId!, { title: e.target.value })}
                  style={{ background: "none", border: "none", fontSize: isMobile ? 18 : 24, fontWeight: 700, color: c.text, width: isMobile ? 150 : 400, fontFamily: "'Zen Maru Gothic', sans-serif", outline: "none" }} />
                <SaveDot status={saving ? "saving" : "saved"} c={c} />
              </div>
            )}
            {view !== "edit" && (
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {isMobile && <div style={{ fontSize: 24 }}>🍵</div>}
                <div style={{ fontSize: isMobile ? 14 : 16, fontWeight: 700, color: c.muted, textTransform: "uppercase", letterSpacing: ".1em" }}>
                  {view === "dash" ? "Dashboard" : view === "list" ? "Journals" : view === "cal" ? "Calendar" : view === "heat" ? "Heatmap" : view === "tags" ? "Tags" : "Review"}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: isMobile ? 8 : 16 }}>
            {view === "edit" && (
              <>
                {!isMobile && <Btn v="mb-ghost" onClick={() => setShareId(curId)} style={{ fontSize: 13, fontWeight: 700 }}>Share</Btn>}
                <Btn v="mb-ghost" onClick={() => setAiOpen(true)} style={{ fontSize: isMobile ? 11 : 13, color: c.accent, fontWeight: 700 }}>✨ AI</Btn>
                <div style={{ width: 1, height: 24, background: c.border }} />
                <button onClick={() => setPrefs({ ...prefs, focusMode: !prefs.focusMode })} title="Focus Mode" style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, opacity: prefs.focusMode ? 1 : .4, transition: "opacity .2s" }}>🧘</button>
              </>
            )}
            {!isMobile && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: c.muted, fontWeight: 700, background: `${c.accent}16`, padding: "6px 14px", borderRadius: 12 }}>
                <span>🔥 {streak} day streak</span>
              </div>
            )}
            {isMobile && view !== "edit" && (
              <button onClick={cycleTheme} style={{ background: "none", border: "none", fontSize: 20 }}>🎨</button>
            )}
            {!isMobile && (
              <button onClick={cycleTheme} title="Change Theme" style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, opacity: 0.6, transition: "opacity .2s" }}>🎨</button>
            )}
          </div>
        </header>

        {/* Views */}
        <div style={{ padding: view === "edit" ? 0 : "32px", fontFamily: c.font || "inherit" }}>
          {view === "dash" && (
            <DashboardView c={c} journals={journals} moods={moods} onMood={handleMood} onNew={addJournal} onOpen={(id) => { setCurId(id); setView("edit"); }} onDelete={deleteJournal}
              onGenerateReflection={handleGenerateReflection} reflection={reflection} isGeneratingReflection={isGeneratingReflection}
              streak={streak} longestStr={calcStreak(journals)} wordGoal={prefs.wordGoal} setWordGoal={(g) => setPrefs({ ...prefs, wordGoal: g })} isMobile={isMobile} />
          )}
          {view === "list" && (
            <div style={{ maxWidth: 800, margin: "0 auto", animation: "fadeUp .3s ease", padding: isMobile ? "0 4px" : 0 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: isMobile ? 24 : 32 }}>
                <div className="ff-serif" style={{ fontSize: isMobile ? 32 : 42, fontWeight: 700, color: c.text }}>
                  My Sanctuary
                </div>
                <Btn v="mb-primary" onClick={() => setView("dash")} style={{ padding: isMobile ? "8px 16px" : "12px 24px", borderRadius: 16, fontWeight: 700, fontSize: isMobile ? 12 : 14 }}>
                  + New
                </Btn>
              </div>
              {filtered.length === 0 ? <EmptyState c={c} onNew={() => setView("dash")} /> : (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  {filtered.map((j, i) => (
                    <div key={j.id} onClick={() => { setCurId(j.id); setView("edit"); }}
                      style={{ 
                        padding: isMobile ? "16px 20px" : "24px 28px", 
                        borderRadius: 20, 
                        background: c.card, 
                        border: `1px solid ${c.border}`, 
                        cursor: "pointer", 
                        transition: "all .2s", 
                        display: "flex", 
                        flexDirection: isMobile ? "column" : "row",
                        justifyContent: "space-between", 
                        alignItems: isMobile ? "flex-start" : "center",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.02)",
                        animation: `fadeUp ${0.1 + i * 0.05}s ease`,
                        gap: isMobile ? 16 : 0
                      }}
                      className="hover-card">
                      <div style={{ minWidth: 0, flex: 1, width: "100%" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                          <span style={{ fontSize: 20 }}>{JOURNAL_TYPES.find(t => t.id === j.type)?.icon}</span>
                          <span style={{ fontSize: isMobile ? 16 : 18, fontWeight: 700, color: c.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{j.title}</span>
                        </div>
                        <div style={{ fontSize: 12, color: c.muted, fontWeight: 600 }}>
                          {formatDate(j.created)} · {wc(j.content)} words
                        </div>
                        <div className="ff-lora" style={{ fontSize: 13, color: c.muted, fontStyle: "italic", marginTop: 8, opacity: 0.8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {j.content?.slice(0, 100).trim() || "Empty sanctuary..."}
                          {j.content?.length > 100 ? "..." : ""}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 10, marginLeft: isMobile ? 0 : 24, width: isMobile ? "100%" : "auto" }}>
                        <Btn v="mb-ghost" onClick={(e) => { e.stopPropagation(); setShareId(j.id); }} style={{ fontSize: 11, fontWeight: 700, flex: isMobile ? 1 : "none" }}>Share</Btn>
                        <Btn v="mb-ghost" onClick={(e) => { e.stopPropagation(); deleteJournal(j.id); }} style={{ fontSize: 11, color: "#ff6b6b", fontWeight: 700, flex: isMobile ? 1 : "none" }}>Delete</Btn>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {view === "cal" && <CalendarView c={c} journals={journals} onOpen={(id) => { setCurId(id); setView("edit"); }} />}
          {view === "heat" && <HeatmapView c={c} journals={journals} streak={streak} longestStr={calcStreak(journals)} onFilterDate={setFilterDate} />}
          {view === "tags" && <TagBrowserView c={c} journals={journals} onOpen={(id) => { setCurId(id); setView("edit"); }} onDelete={deleteJournal} />}
          {view === "year" && <YearInReviewView c={c} journals={journals} />}
          {view === "edit" && curJournal && (
            <EditorView c={c} journal={curJournal} onUpdate={updateJournal} onDelete={deleteJournal} focusMode={prefs.focusMode} typewriter={prefs.typewriter}
              sketchRef={sketchRef} artRef={artRef} brushColor={brushColor} setBrushColor={setBrushColor} brushSize={brushSize} setBrushSize={setBrushSize}
              sketchTool={sketchTool} setSketchTool={setSketchTool} sketchBg={sketchBg} setSketchBg={setSketchBg} dm={prefs.dm}
              wordGoal={prefs.wordGoal} setWordGoal={(g: number) => setPrefs({ ...prefs, wordGoal: g })} sentFocus={prefs.sentFocus} />
          )}
        </div>

        {/* Footer Widgets */}
        {view === "edit" && !prefs.focusMode && (
          <div style={{ position: "fixed", bottom: 24, right: 32, display: "flex", alignItems: "center", gap: 16, zIndex: 80 }}>
            <WordGoalWidget c={c} current={wc(curJournal?.content)} goal={prefs.wordGoal} onSetGoal={(g) => setPrefs({ ...prefs, wordGoal: g })} />
          </div>
        )}
      </main>

      {/* Bottom Navigation (Mobile) */}
      {isMobile && !prefs.focusMode && (
        <nav style={{ 
          height: 70, 
          background: c.card, 
          borderTop: `1px solid ${c.border}`, 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "space-around",
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          paddingBottom: "env(safe-area-inset-bottom)"
        }}>
          {[
            { id: "dash", label: "Dash", icon: "🏠" },
            { id: "list", label: "Entries", icon: "📖" },
            { id: "cal", label: "Cal", icon: "📅" },
            { id: "year", label: "Review", icon: "✨" },
          ].map(n => (
            <button key={n.id} onClick={() => setView(n.id as any)}
              style={{ 
                display: "flex", 
                flexDirection: "column", 
                alignItems: "center", 
                gap: 4, 
                background: "none", 
                border: "none", 
                color: view === n.id ? c.accent : c.muted,
                transition: "all .2s",
                padding: "8px 12px",
                borderRadius: 12
              }}>
              <span style={{ fontSize: 20 }}>{n.icon}</span>
              <span style={{ fontSize: 10, fontWeight: 700 }}>{n.label}</span>
            </button>
          ))}
          <button onClick={() => addJournal("stream")}
            style={{ 
              width: 44, 
              height: 44, 
              borderRadius: "50%", 
              background: c.accent, 
              color: "#fff", 
              border: "none", 
              fontSize: 24, 
              display: "flex", 
              alignItems: "center", 
              justifyContent: "center",
              boxShadow: `0 4px 12px ${c.accent}44`,
              marginTop: -20
            }}>
            +
          </button>
        </nav>
      )}

      {/* Modals */}
      {aiOpen && <AiChatPanel c={c} journal={curJournal} journals={journals} onClose={() => setAiOpen(false)} />}
      {shareId && journals.find(j => j.id === shareId) && (
        <ShareModal c={c} journal={journals.find(j => j.id === shareId)!} onClose={() => setShareId(null)} />
      )}
    </div>
  );
}
