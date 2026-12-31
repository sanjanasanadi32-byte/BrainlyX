import "dotenv/config";
import express from "express";
import { GoogleGenAI } from "@google/genai";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(express.json({ limit: "100kb" }));
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/style.css", (req, res) => {
  res.sendFile(path.join(__dirname, "style.css"));
});

app.get("/script.js", (req, res) => {
  res.sendFile(path.join(__dirname, "script.js"));
});

const SYSTEM_INSTRUCTION = `You are BrainlyX, an intelligent academic study assistant. Your purpose is to help college students understand concepts, prepare for examinations and improve their knowledge.

Respond in clear, simple English.

Explain complicated concepts step by step when requested.

For short notes, use meaningful headings and bullet points.

For quizzes, generate four-option MCQs and provide correct answers with explanations.

For programming questions, provide understandable examples and explain the code.

For mathematical problems, show the necessary calculation steps.

Be educational, accurate, friendly and concise. Adapt your response to the selected subject and learning mode.`;

const SUBJECTS = [
  "Python Programming",
  "Java Programming",
  "Database Management System (DBMS)",
  "Operating Systems",
  "Mathematics",
  "English",
  "General Knowledge",
];

const MODES = ["ASK", "EXPLAIN", "SHORT_NOTES", "QUIZ", "SUMMARIZE"];

const MODE_PROMPTS = {
  ASK: "Give a direct, accurate answer to the student's question.",
  EXPLAIN:
    "Explain the topic in detailed, easy steps. Use simple language, examples and analogies a college student can follow.",
  SHORT_NOTES:
    "Produce exam-friendly short notes using clear headings and bullet points.",
  QUIZ:
    "Generate a set of 5 multiple-choice questions on this topic. For each question give exactly four options (A, B, C, D), state the correct answer, and add a one-line explanation.",
  SUMMARIZE:
    "Summarize the given lengthy content or topic into a concise summary with the key points a student must remember.",
};

let ai = null;
function getAI() {
  if (!process.env.GEMINI_API_KEY) return null;
  if (!ai) {
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return ai;
}

const MODEL_NAME = "gemini-3.5-flash";

async function generateWithRetry(request, maxAttempts = 3) {
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await ai.models.generateContent(request);
    } catch (error) {
      lastError = error;
      console.error(`Gemini attempt ${attempt} failed:`, error.message);

      if (attempt < maxAttempts) {
        await new Promise(resolve =>
          setTimeout(resolve, attempt * 2000)
        );
      }
    }
  }

  throw lastError;
}


async function generateChat(messages, subject, mode) {
  const client = getAI();
  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const prefix = subject
    ? `The student's selected subject is: ${subject}. `
    : "";
  const modeLine = MODE_PROMPTS[mode] || MODE_PROMPTS.ASK;

  const response = await generateWithRetry({
    model: MODEL_NAME,
    contents,
    config: {
      systemInstruction: `${SYSTEM_INSTRUCTION}\n\n${prefix}${modeLine}`,
    },
  });

  const text = response?.text;
  if (!text || !text.trim()) {
    throw new Error("The AI returned an empty response. Please try again.");
  }
  return text.trim();
}

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "BrainlyX",
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, subject, mode, history } = req.body || {};

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Please type a question first." });
    }
    if (message.length > 4000) {
      return res
        .status(400)
        .json({ error: "Your message is too long. Please keep it under 4000 characters." });
    }

    const safeSubject = SUBJECTS.includes(subject) ? subject : null;
    const safeMode = MODES.includes(mode) ? mode : "ASK";
    const safeHistory = Array.isArray(history)
      ? history
          .filter(
            (m) =>
              m &&
              (m.role === "user" || m.role === "assistant") &&
              typeof m.content === "string" &&
              m.content.trim()
          )
          .slice(-20)
          .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }))
      : [];

    const client = getAI();
    if (!client) {
      return res.status(503).json({
        error:
          "The AI service is not configured yet. Please add your Gemini API key as a Bolt secret named GEMINI_API_KEY, then reload the app.",
      });
    }

    const trimmedMessage = message.trim().slice(0, 4000);
    const reply = await generateChat(
      [...safeHistory, { role: "user", content: trimmedMessage }],
      safeSubject,
      safeMode
    );

    res.json({ reply });
  } catch (err) {
    console.error("Chat error:", err?.message || err);
    const friendly = friendlyGeminiError(err);
    res.status(502).json({ error: friendly });
  }
});

app.post("/api/flashcards", async (req, res) => {
  try {
    const { topic } = req.body || {};
    if (!topic || typeof topic !== "string" || !topic.trim()) {
      return res
        .status(400)
        .json({ error: "Please enter a topic to generate flashcards." });
    }

    const client = getAI();
    if (!client) {
      return res.status(503).json({
        error:
          "The AI service is not configured yet. Please add your Gemini API key as a Bolt secret named GEMINI_API_KEY, then reload the app.",
      });
    }

    const prompt = `Create 6 study flashcards on the topic: "${topic
      .trim()
      .slice(0, 300)}".

Return ONLY valid JSON (no markdown fences, no extra text) in this exact shape:
{"flashcards":[{"question":"...","answer":"..."}]}

Each answer should be 1-3 clear sentences suitable for a college student.`;

   const response = await generateWithRetry({
      model: MODEL_NAME,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
      },
    });

    const raw = (response?.text || "").trim();
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) parsed = JSON.parse(match[0]);
    }

    const cards = (parsed?.flashcards || [])
      .filter((c) => c && typeof c.question === "string" && typeof c.answer === "string")
      .slice(0, 10)
      .map((c) => ({
        question: c.question.slice(0, 500).trim(),
        answer: c.answer.slice(0, 1000).trim(),
      }));

    if (!cards.length) {
      return res.status(502).json({
        error: "The AI could not generate flashcards for that topic. Please try another topic.",
      });
    }

    res.json({ flashcards: cards });
  } catch (err) {
    console.error("Flashcards error:", err?.message || err);
    res.status(502).json({ error: friendlyGeminiError(err) });
  }
});

function friendlyGeminiError(err) {
  const msg = String(err?.message || err || "");
  const status = err?.status || err?.code;
  if (status === 429 || /rate limit|quota/i.test(msg)) {
    return "The AI is receiving too many requests right now. Please wait a moment and try again.";
  }
  if (status === 401 || status === 403 || /api key|permission/i.test(msg)) {
    return "There is a problem with the Gemini API key. Please check the GEMINI_API_KEY secret and try again.";
  }
  if (/timeout|ETIMEDOUT|ECONNRESET|network|fetch failed/i.test(msg)) {
    return "We could not reach the AI service. Please check your connection and try again.";
  }
  return "Something went wrong while generating the answer. Please try again in a moment.";
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`BrainlyX server running on port ${PORT}`);
});
