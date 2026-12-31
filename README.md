# BrainlyX – Your Personal Smart Study Buddy

BrainlyX is an AI-powered study assistant for college students. Ask academic questions, get step-by-step explanations, generate exam-ready short notes, practice with auto-generated MCQ quizzes, summarize long topics, and create flip-style flashcards — all powered by Google Gemini.

## Overview

- **AI Chatbot** with conversation memory, per-message timestamps and one-click copy.
- **7 subjects**: Python Programming, Java Programming, DBMS, Operating Systems, Mathematics, English, General Knowledge.
- **5 learning modes**: ASK, EXPLAIN, SHORT NOTES, QUIZ, SUMMARIZE.
- **Flashcard generator** — any topic becomes clickable question/answer cards.
- **Chat history** saved in your browser, restorable with one click.
- **Export** any conversation as a `.txt` file.
- **Dark / light mode**, quick-question suggestions, responsive mobile layout.

## Technologies

| Layer    | Technology                     |
| -------- | ------------------------------ |
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend  | Node.js + Express              |
| AI       | Google Gemini (`@google/genai`) |
| Config   | dotenv                         |

## Project Structure

```
brainlyx/
  server.js          # Express server + Gemini API endpoints
  package.json
  .env.example       # Sample environment variables
  public/
    index.html       # Frontend layout
    style.css        # Styling, theme and responsive design
    script.js        # Chat, flashcards, history, export logic
```

## Installation

```bash
npm install
```

## Gemini API Key Configuration

1. Get a free API key from [Google AI Studio](https://aistudio.google.com/apikey).
2. Add it as a **Bolt secret** named `GEMINI_API_KEY` (click the key/secrets icon in the Bolt header), **or**
3. For local runs, copy `.env.example` to `.env` and set:

```
GEMINI_API_KEY=your_actual_key_here
```

The key is used only on the backend and is never sent to the browser.

## Run Locally

```bash
npm start
```

The server listens on the `PORT` provided by the environment (defaults to 3000) and binds to `0.0.0.0`. Open the printed URL in your browser — frontend and API are served from the same server.

## Using the Bolt Preview

No extra setup needed: Bolt starts the server automatically using the `start` script, and the live preview loads the frontend directly from the Express server. All API calls use relative URLs (`/api/chat`, `/api/flashcards`, `/api/health`), so the preview works without any configuration.

## API Endpoints

| Method | Endpoint          | Description                                              |
| ------ | ----------------- | -------------------------------------------------------- |
| GET    | `/api/health`     | Server status and whether the AI key is configured       |

# BrainlyX – AI Study Assistant

🚀 **Live Website:** https://brainlyx-vjh1.onrender.com/

BrainlyX is an AI-powered study assistant designed to help students learn effectively.

## Features
- AI Study Assistant
- Subject-based learning
- Short Notes
- MCQ Quiz Generation
- Flashcards
- Chat History
- Dark Mode

## Technologies Used
- HTML
- CSS
- JavaScript
- Node.js
- Gemini API
- Render
- GitHub

## Live Demo
Visit: https://brainlyx-vjh1.onrender.com/
| POST   | `/api/chat`       | `{ message, subject, mode, history }` → `{ reply }`      |
| POST   | `/api/flashcards` | `{ topic }` → `{ flashcards: [{ question, answer }] }`   |
