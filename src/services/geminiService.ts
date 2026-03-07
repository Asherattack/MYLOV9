import { GoogleGenAI, Type } from "@google/genai";
import { JournalEntry, AiMode, Reflection } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const generateSoulMirror = async (journals: JournalEntry[]): Promise<Reflection | null> => {
  const recent = journals
    .filter(j => !j.archived && j.content?.trim())
    .sort((a, b) => b.updated - a.updated)
    .slice(0, 15);

  if (recent.length < 3) return null;

  const sample = recent.map(j => `[${new Date(j.created).toLocaleDateString()}] ${j.title}: ${j.content?.slice(0, 300)}`).join("\n\n");

  const prompt = `You are the "Soul Mirror" for a private journal app called RVIVE. 
Based on these recent entries, provide a poetic, deeply perceptive weekly reflection.
Do not just summarize. Identify 2-3 recurring themes or "emotional threads".
Offer a gentle, encouraging thought for the week ahead.
Write in second person ("you"). Be warm, brief, and literary.

Entries:
${sample}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: { type: Type.STRING, description: "The poetic reflection text (2-3 paragraphs)" },
            themes: { type: Type.ARRAY, items: { type: Type.STRING }, description: "2-3 recurring themes identified" },
            encouragement: { type: Type.STRING, description: "A short, encouraging closing thought" },
          },
          required: ["content", "themes", "encouragement"]
        }
      }
    });

    const data = JSON.parse(response.text || "{}");
    return {
      id: Math.random().toString(36).slice(2, 9),
      date: new Date().toISOString(),
      ...data
    };
  } catch (error) {
    console.error("Soul Mirror Error:", error);
    return null;
  }
};

export const generateAiResponse = async (
  messages: { role: "user" | "assistant"; content: string }[],
  mode: AiMode,
  journal?: JournalEntry,
  journals: JournalEntry[] = []
) => {
  const basePersonality = `You are MYHELPER, a whimsical, warm, and dreamy writing companion inside a private journaling app called RVIVE. You are not a therapist — you are more like a soft-spoken, perceptive friend who loves writing, scrapbooking, and whimsical reflections. You respond with warmth, brevity and substance. Your tone is airy and calming. Avoid bullet lists unless truly needed. Write naturally, as if speaking to someone you respect. Never be preachy. Avoid hollow affirmations. Get straight to the point with care.`;

  const modePrompts = {
    companion: `You are in open companion mode. Follow the user's lead. Be curious, engaged, and thoughtful. Ask one question at a time if you ask any.`,
    reflect: `You are guiding the user in reflection on what they have written. Help them notice patterns, surface deeper feelings, find meaning in what they have recorded. Be gentle and generative — help them see their own wisdom.`,
    unstuck: `The user may be experiencing writer's block or not knowing what to write. Help them find an entry point. Offer a single evocative question or a small concrete exercise. Keep suggestions short and inviting, not prescriptive.`,
    analyse: `Analyse the writing and journal themes the user shares with you. Notice recurring words, moods, patterns, themes, tensions. Be incisive but compassionate. Point out things the user might not have noticed themselves.`,
  };

  let contextBlock = "";
  if (journal && journal.content?.trim()) {
    contextBlock = `\n\nThe user currently has this journal entry open:\nTitle: "${journal.title}" (${journal.type} journal)\nContent:\n---\n${journal.content.slice(0, 1800)}\n---`;
  }

  const recentJournals = journals
    .filter(j => !j.archived && j.content?.trim() && j.id !== journal?.id)
    .sort((a, b) => new Date(b.updated).getTime() - new Date(a.updated).getTime())
    .slice(0, 3);

  let recentBlock = "";
  if (recentJournals.length > 0) {
    recentBlock = "\n\nOther recent journals for context:\n" + recentJournals.map(j =>
      `- "${j.title}" (${j.type}): ${j.content?.slice(0, 120).trim()}…`
    ).join("\n");
  }

  const systemInstruction = `${basePersonality}\n\nMode: ${modePrompts[mode]}${contextBlock}${recentBlock}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: messages.map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      })),
      config: {
        systemInstruction,
        maxOutputTokens: 1000,
        temperature: 0.7,
      },
    });

    return response.text || "I'm sorry, I couldn't generate a response.";
  } catch (error) {
    console.error("Gemini AI Error:", error);
    return "Something went wrong reaching the AI. Please try again.";
  }
};

export const generateAiImage = async (prompt: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-image-preview",
      contents: {
        parts: [{ text: `A whimsical, dreamy, pastel-colored illustration of: ${prompt}. Soft lighting, airy atmosphere, high quality.` }],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: "1K",
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Gemini Image Generation Error:", error);
    return null;
  }
};

export const generateYearReview = async (year: number, yearJournals: JournalEntry[]) => {
  const totalWords = yearJournals.reduce((a, j) => a + (j.content?.trim().split(/\s+/).length || 0), 0);
  const totalEntries = yearJournals.length;

  const sample = yearJournals
    .sort((a, b) => new Date(a.created).getTime() - new Date(b.created).getTime())
    .slice(0, 20)
    .map(j => `[${new Date(j.created).toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${j.type}] ${j.title}: ${j.content?.slice(0, 200).trim()}`)
    .join("\n\n");

  const prompt = `You are writing a warm, personal, literary Year in Review for someone's private journal app called RVIVE. Based on their ${year} journal entries below, write a beautiful 4-6 paragraph retrospective that:
- Opens with the emotional weather of their year
- Names 2-3 specific recurring themes you notice (use their actual words where fitting)
- Identifies one moment of growth or shift
- Ends with a forward-looking sentence into next year
Write in second person ("you"), warmly, like a perceptive friend summarising their year back to them. Be specific, not generic. Total length: ~350 words.

Their ${year} entries (${totalEntries} total, ${totalWords} words):
${sample}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        maxOutputTokens: 1200,
        temperature: 0.8,
      },
    });

    return response.text || "Unable to generate review.";
  } catch (error) {
    console.error("Gemini AI Error (Year Review):", error);
    return "Something went wrong. Please try again.";
  }
};

export const generateAssistantChatResponse = async (
  messages: { role: "user" | "assistant"; content: string }[],
  journals: JournalEntry[]
) => {
  const context = journals
    .filter(j => !j.archived && j.content?.trim())
    .sort((a, b) => new Date(b.updated).getTime() - new Date(a.updated).getTime())
    .slice(0, 10)
    .map(j => `[${new Date(j.created).toLocaleDateString()}] ${j.title}: ${j.content?.slice(0, 300)}`)
    .join("\n\n");

  const systemInstruction = `You are RVIVE Assistant, a wise, empathetic, and slightly whimsical writing companion. 
  You are helping the user reflect on their journey. You have access to a summary of their recent journals to provide context.
  Be warm, literary, and insightful. Help them find patterns or offer writing prompts.
  
  Recent Journal Context:
  ${context}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: messages.map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      })),
      config: {
        systemInstruction,
        maxOutputTokens: 1000,
        temperature: 0.7,
      },
    });

    return response.text || "I'm here to listen and guide you.";
  } catch (error) {
    console.error("Assistant Chat Error:", error);
    return "I'm having a bit of trouble connecting. Let's try again in a moment.";
  }
};
