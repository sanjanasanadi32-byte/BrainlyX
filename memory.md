# Project memory

## Product intent & audience

- **BrainlyX – Smart Study Buddy**: Node.js/Express AI study chatbot for college students; explain concepts, exam prep, notes, quizzes, flashcards.
- Target audience: college students; responses must be simple, student-friendly English.
- AI: Google Gemini via official `@google/genai` SDK; key read only server-side from `process.env.GEMINI_API_KEY` (not yet configured — user instructed to add it as a Bolt secret).
- Endpoints: `GET /api/health`, `POST /api/chat` (message, subject, mode, history), `POST /api/flashcards` (topic).
- Five learning modes shape Gemini output: ASK, EXPLAIN, SHORT NOTES, QUIZ (4-option MCQs), SUMMARIZE. Seven subjects: Python, Java, DBMS, OS, Mathematics, English, General Knowledge.
- Fixed Gemini system instruction defined in the original spec; README required covering setup, key config, Bolt preview.

## Brand personality & voice

- Friendly, encouraging, educational tutor tone — accurate, clear, concise, step-by-step when needed.
- App copy and errors should feel approachable (friendly error messages, no raw server errors leaked).

## Visual design & UX direction

- Modern educational dashboard: blue/purple/white palette, rounded cards/buttons, modern typography, clean sidebar navigation (New Chat, Study Assistant, Flashcards, Chat History, Settings).
- Chat window with distinct user/AI bubbles, timestamps, copy buttons, loading animation while generating.
- Dark/light mode toggle (sidebar + settings); live AI status indicator in Settings.
- Flashcards as clickable flip cards; chat history auto-saved in browser localStorage (reopen/delete from sidebar).
- Smooth but lightweight transitions; avoid overcrowding; responsive desktop and mobile.

## Decisions, constraints & rationale

- Preview constraints: bind `0.0.0.0`, use environment `PORT`, Express static middleware serves frontend; no hardcoded localhost, no separate processes.
- API key stays server-side only, never exposed to browser; `.env` gitignored.
- Input validation: reject empty/invalid messages; friendly handling of Gemini and network failures.
- Export chat as TXT; quick question suggestions; clear-chat button.
- Build priority: working chatbot + Gemini integration first, then subjects/modes/history, then flashcards/export/dark mode.
- **Deployment finding**: Bolt publishing only serves static build output (e.g., `dist/` with `index.html`); it never runs `server.js`. The earlier no-op `build` script caused the "no build output directory" publish error and was rejected — to be removed and replaced with a real build script that copies `public/` into `dist/`.
- **Agreed deployment plan** (proposed, pending user go-ahead): (1) real copy-to-`dist` build script replacing the no-op; (2) move Gemini logic from `server.js` into two Bolt server functions (`chat`, `flashcards`) preserving system instruction, subjects, modes, validation, friendly errors, with key via Bolt secret; (3) point frontend at server functions for the published site while keeping Express working for preview/local. Do not delete Express backend, Gemini integration, or flashcards.
- Alternative if keeping single Express app: deploy to a Node host (Render/Railway/Fly.io) outside Bolt.
- User explicitly wants explanations of required changes before applying them.

## Open questions & assumptions

- User has not yet confirmed the server-functions deployment plan.
- Gemini API key not configured — chat returns friendly "key missing" message; AI responses untested with a real key, both in preview and (planned) server functions.
- Published-site AI features depend on the key being added as a Bolt secret.
- Specific Gemini model choice may need adjusting depending on SDK version.
- No persistence beyond localStorage — chat history is device-local; storage shape/cap unspecified.