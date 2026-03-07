import { JournalType, Mood, AmbientSound } from "./types";

export const JOURNAL_TYPES: { id: JournalType; label: string; icon: string; desc: string; color: string }[] = [
  { id: "stream", label: "Morning Pages", icon: "✦", desc: "Free-flowing thoughts", color: "#FFD1DC" },
  { id: "gratitude", label: "Gratitude", icon: "◇", desc: "Daily thankfulness", color: "#B5EAD7" },
  { id: "bullet", label: "Bullet Journal", icon: "◉", desc: "Plans & tracking", color: "#C7CEEA" },
  { id: "dream", label: "Dream Journal", icon: "◌", desc: "Nightly visions", color: "#FFDAC1" },
  { id: "travel", label: "Travel", icon: "△", desc: "Places & memories", color: "#E2F0CB" },
  { id: "food", label: "Food Journal", icon: "○", desc: "Meals & mood", color: "#FFD1DC" },
  { id: "art", label: "Art Journal", icon: "◈", desc: "Sketches & images", color: "#B5EAD7" },
  { id: "sketch", label: "Free Sketch", icon: "✏", desc: "Draw without limits", color: "#C7CEEA" },
  { id: "scrapbook", label: "Scrapbook", icon: "🖼", desc: "Photos & AI art", color: "#FFD1DC" },
];

export const SKETCH_TOOLS = ["pen", "brush", "pencil", "eraser", "fill"];
export const PALETTE = ["#FFD1DC", "#B5EAD7", "#C7CEEA", "#FFDAC1", "#E2F0CB", "#F8F0FF", "#FFB6C1", "#D4C5A9", "#4A4E69", "#2D2A32", "#FFFFFF"];
export const SLEEP_QUALITY = ["☽ Poor", "☽☽ Fair", "☽☽☽ Good", "☽☽☽☽ Deep"];

export const MOODS: Mood[] = [
  { id: "ecstatic", label: "Ecstatic", color: "#FFD1DC" },
  { id: "happy", label: "Happy", color: "#B5EAD7" },
  { id: "calm", label: "Calm", color: "#C7CEEA" },
  { id: "meh", label: "Meh", color: "#FFDAC1" },
  { id: "anxious", label: "Anxious", color: "#E2F0CB" },
  { id: "sad", label: "Sad", color: "#F8F0FF" },
  { id: "angry", label: "Angry", color: "#FFB6C1" },
];

export const PROMPTS: Record<JournalType, string[]> = {
  stream: ["What's weighing on you right now?", "Start with the weather inside your head.", "What would you tell your past self today?", "What do you want to remember about this moment?", "Where do your thoughts keep returning to?"],
  gratitude: ["What almost went unnoticed today?", "Name one small thing that made you feel held.", "Who quietly made your day easier?", "What did your body do today that you're grateful for?", "What ordinary moment felt secretly beautiful?"],
  dream: ["What feelings lingered when you woke?", "Was there a symbol or image that stayed with you?", "Who appeared in your dream, and why might they?", "What did the light look like in your dream?", "What emotion did you feel most intensely?"],
  travel: ["What surprised you about this place?", "Describe one sound you'll remember.", "What did you eat, and how did it taste?", "What did you notice that tourists miss?", "What does this place smell like?"],
  food: ["How did the first bite feel?", "What memories does this meal bring up?", "Who would you share this dish with?", "What would you change next time?", "Describe the texture in one sentence."],
  bullet: ["What's the one thing that would make today a win?", "What are you avoiding that needs doing?", "What did yesterday teach you?", "What can you let go of today?", "What are you most looking forward to?"],
  art: ["What emotion drove this piece?", "What are you trying to say that words can't?", "What surprised you in the process?", "What would you do differently?", "What does this work mean to you right now?"],
  sketch: ["What are you feeling in your hands today?", "What shape keeps appearing in your mind?", "Draw what you can't say out loud.", "What texture do you want to explore?", "Let your hand move without thinking."],
  scrapbook: ["What moment do you want to freeze in time?", "What colors represent your mood right now?", "If this memory was a photo, what would it look like?", "What's the most beautiful thing you saw today?", "Combine an image with a feeling."],
};

export const STORAGE_KEY = "rvive_journals";
export const MOODS_KEY = "rvive_moods";
export const PREFS_KEY = "rvive_prefs";

export const AMBIENT_SOUNDS: AmbientSound[] = [
  { id: "none", label: "Silence", emoji: "○" },
  { id: "rain", label: "Rain", emoji: "🌧", freq: 440, type: "rain" },
  { id: "fire", label: "Fireplace", emoji: "🔥", freq: 120, type: "fire" },
  { id: "cafe", label: "Café", emoji: "☕", freq: 600, type: "cafe" },
  { id: "forest", label: "Forest", emoji: "🌿", freq: 200, type: "forest" },
  { id: "waves", label: "Ocean", emoji: "🌊", freq: 80, type: "waves" },
  { id: "crickets", label: "Crickets", emoji: "🦗", freq: 3000, type: "crickets" },
];

export const THEMES: Record<string, any> = {
  matcha: {
    bg: "#F0F5E8",
    card: "#FFFFFF",
    text: "#2C3E20",
    muted: "#5C7A4E",
    border: "#D4E8CB",
    accent: "#7B9E6B",
    inputBg: "#F8FAF4",
    canvasBg: "#F8FAF4",
    activeItem: "#E8F0E0",
    activeBorder: "#A8C99B",
    font: "'Zen Maru Gothic', sans-serif",
    ambient: "forest",
  },
  neon: {
    bg: "#000000",
    card: "#000000",
    text: "#CCFF00",
    muted: "#99BB00",
    border: "#CCFF00",
    accent: "#CCFF00",
    inputBg: "#000000",
    canvasBg: "#000000",
    activeItem: "#1A1A00",
    activeBorder: "#CCFF00",
    font: "'Outfit', sans-serif",
    ambient: "none",
  },
  light: {
    bg: "#F8F0FF",
    card: "#FFFFFF",
    text: "#2D2A32",
    muted: "#8E8CA3",
    border: "#E9E5F3",
    accent: "#9aab8c",
    inputBg: "#FDFBFF",
    canvasBg: "#FFFFFF",
    activeItem: "#F4F1FA",
    activeBorder: "#D6D1E8",
  },
  dark: {
    bg: "#1A181E",
    card: "#252229",
    text: "#E0DEE3",
    muted: "#9B98A1",
    border: "#35323B",
    accent: "#9aab8c",
    inputBg: "#1E1C22",
    canvasBg: "#1E1C22",
    activeItem: "#2D2A32",
    activeBorder: "#45424D",
  },
  forest: {
    bg: "#1B261B",
    card: "#243124",
    text: "#D9E4D9",
    muted: "#8A9A8A",
    border: "#2F3F2F",
    accent: "#A3B18A",
    inputBg: "#1D291D",
    canvasBg: "#1D291D",
    activeItem: "#2D3D2D",
    activeBorder: "#3F4F3F",
    font: "'Zen Maru Gothic', sans-serif",
    ambient: "crickets",
  },
  beach: {
    bg: "#FFF5E1",
    card: "#FFFBF2",
    text: "#5D4037",
    muted: "#A1887F",
    border: "#FFE0B2",
    accent: "#FF8A65",
    inputBg: "#FFFAF0",
    canvasBg: "#FFFAF0",
    activeItem: "#FFF3E0",
    activeBorder: "#FFCC80",
    font: "'Outfit', sans-serif",
    ambient: "waves",
  },
  ink: {
    bg: "#F5F2ED",
    card: "#FFFFFF",
    text: "#1A1A1A",
    muted: "#666666",
    border: "#D1CDC7",
    accent: "#333333",
    inputBg: "#F9F7F4",
    canvasBg: "#FFFFFF",
    activeItem: "#F0EDE9",
    activeBorder: "#B8B4AE",
    font: "'Libre Baskerville', serif",
    ambient: "none",
  }
};
